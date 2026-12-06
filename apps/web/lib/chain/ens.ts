import {
  type Address,
  createPublicClient,
  decodeAbiParameters,
  decodeFunctionResult,
  encodeFunctionData,
  getAddress,
  type Hex,
  http,
  namehash,
  parseAbi,
  recoverTypedDataAddress,
  toHex,
} from "viem";
import { packetToBytes } from "viem/ens";
import { ENS, HEDERA } from "./deployment";

// The fleet is whatever is named under the parent on Sepolia ENS (ENSv2): the names are listed from
// the parent's subregistry, each name's records are read through the Universal Resolver, and every
// claim a name makes is checked against Hedera before the site shows it as verified.

const hederaCoinType = BigInt(0x80000000 + HEDERA.chainId);
const zero = "0x0000000000000000000000000000000000000000";
const logSpan = 40_000n;
const cacheMs = 60_000;
const retryMs = 5_000;

const universal = parseAbi([
  "function resolve(bytes name, bytes data) view returns (bytes, address)",
]);
const records = parseAbi([
  "function text(bytes32 node, string key) view returns (string)",
  "function addr(bytes32 node, uint256 coinType) view returns (bytes)",
  "function data(bytes32 node, string key) view returns (bytes)",
]);
const registry = parseAbi([
  "function getSubregistry(string label) view returns (address)",
  "function findOwner(string label) view returns (address)",
  "event LabelRegistered(uint256 indexed tokenId, bytes32 indexed labelHash, string label, address owner, uint64 expiry, address indexed sender)",
]);
const agentRegistry = parseAbi([
  "function ownerOf(uint256 agentId) view returns (address)",
  "function tokenURI(uint256 agentId) view returns (string)",
]);
const jsonUri = "data:application/json;base64,";
const consentTypes = {
  Consent: [
    { name: "node", type: "bytes32" },
    { name: "accountChainId", type: "uint256" },
    { name: "account", type: "address" },
    { name: "expiresAt", type: "uint256" },
  ],
} as const;
const consentDomain = { name: "ENS Name Owned Accounts", version: "1", chainId: ENS.chainId };

// publicnode refuses batched calls, so each read is its own request.
const sepolia = createPublicClient({ transport: http(ENS.rpcUrl) });
const hedera = createPublicClient({ transport: http(HEDERA.rpcUrl) });

export type Checks = {
  /** The name carries the ENSIP-25 link to its ERC-8004 entry. */
  linked: boolean;
  /** That entry is owned by the account on the name. */
  owned: boolean;
  /** The account signed its consent to be listed (ENSIP-28); null when it has not signed yet. */
  consented: boolean | null;
  /** The ERC-8004 entry names this ENS name back; null when the entry has no readable card. */
  claimed: boolean | null;
};

export type Named = {
  label: string;
  name: string;
  /** The Hedera account on the name, as an EVM address. */
  address: Address | null;
  /** Its ERC-8004 id on Hedera, when the name links to our registry. */
  agentId: number | null;
  description: string;
  status: string | null;
  bondHbar: number | null;
  /** Its page, from `agent-endpoint[web]`. */
  endpoint: string | null;
  paysInHbar: boolean;
  kind: "agent" | "service";
  /** For a service: what it sells, its price and where it is paid over x402. */
  sells: string | null;
  priceHbar: number | null;
  payEndpoint: string | null;
  /** For a regrown agent: what it plays and which agent it replaced. */
  strategy: string | null;
  params: Record<string, number> | null;
  generation: number | null;
  parent: string | null;
  replaces: string | null;
  checks: Checks;
  verified: boolean;
};

export const ensLink = (name: string) => `${ENS.app}/${name}`;

async function resolve(name: string, call: Hex) {
  const [out] = await sepolia.readContract({
    address: ENS.universalResolver,
    abi: universal,
    functionName: "resolve",
    args: [toHex(packetToBytes(name)), call],
  });
  return out;
}

async function textOf(name: string, key: string) {
  const args = [namehash(name), key] as const;
  const data = await resolve(
    name,
    encodeFunctionData({ abi: records, functionName: "text", args }),
  );
  return decodeFunctionResult({ abi: records, functionName: "text", data });
}

async function dataOf(name: string, key: string) {
  const args = [namehash(name), key] as const;
  const data = await resolve(
    name,
    encodeFunctionData({ abi: records, functionName: "data", args }),
  );
  return decodeFunctionResult({ abi: records, functionName: "data", data });
}

async function addrOf(name: string, coinType: bigint) {
  const args = [namehash(name), coinType] as const;
  const data = await resolve(
    name,
    encodeFunctionData({ abi: records, functionName: "addr", args }),
  );
  return decodeFunctionResult({ abi: records, functionName: "addr", data });
}

type Context = Record<string, unknown>;

export function parseContext(text: string): Context | null {
  try {
    const context: unknown = JSON.parse(text);
    return context && typeof context === "object" ? (context as Context) : null;
  } catch {
    return null;
  }
}

const labelIn = (name: unknown) =>
  typeof name === "string" && name.endsWith(`.${ENS.parent}`)
    ? name.slice(0, -ENS.parent.length - 1)
    : null;

const text = (value: unknown) => (typeof value === "string" ? value : null);
const number = (value: unknown) => (typeof value === "number" ? value : null);

export function lineageOf(context: Context | null) {
  const params =
    context?.params && typeof context.params === "object"
      ? Object.entries(context.params).filter(
          (entry): entry is [string, number] => typeof entry[1] === "number",
        )
      : [];
  return {
    strategy: text(context?.strategy),
    params: params.length ? Object.fromEntries(params) : null,
    generation: Number.isInteger(context?.generation) ? (context!.generation as number) : null,
    parent: labelIn(context?.parent),
    replaces: labelIn(context?.replaces),
  };
}

export function parseRegistration(key: string | null) {
  const match = /^agent-registration\[(0x[0-9a-fA-F]+)\]\[([^[\]]+)\]$/.exec(key ?? "");
  return match ? { registry: match[1]!.toLowerCase(), agentId: match[2]! } : null;
}

/** Whether an ERC-8004 card names the ENS name as one of its services; null for an unreadable card. */
export function claimOf(uri: string | null, name: string) {
  if (!uri?.startsWith(jsonUri)) return null;
  try {
    const card = JSON.parse(atob(uri.slice(jsonUri.length))) as {
      services?: { name?: string; endpoint?: string }[];
    };
    return (card.services ?? []).some(
      (service) => service.name === "ENS" && service.endpoint === name,
    );
  } catch {
    return null;
  }
}

async function labelsUnder(subregistry: Address) {
  const head = await sepolia.getBlockNumber();
  const labels = new Set<string>();
  for (let from = ENS.firstBlock; from <= head; from += logSpan) {
    const to = from + logSpan - 1n < head ? from + logSpan - 1n : head;
    const logs = await sepolia.getLogs({
      address: subregistry,
      event: registry[2],
      fromBlock: from,
      toBlock: to,
    });
    for (const log of logs) if (log.args.label) labels.add(log.args.label);
  }
  const list = [...labels];
  const owners = await Promise.all(
    list.map((label) =>
      sepolia.readContract({
        address: subregistry,
        abi: registry,
        functionName: "findOwner",
        args: [label],
      }),
    ),
  );
  return list.filter((_, i) => owners[i] !== zero);
}

async function consentOf(name: string, address: Address) {
  const [list, proof] = await Promise.all([
    dataOf(name, `accounts[${HEDERA.chainId}]`),
    dataOf(name, `accounts[${HEDERA.chainId}][${address.toLowerCase()}]`),
  ]);
  if (list === "0x" && proof === "0x") return null;
  try {
    const listed = list.toLowerCase().includes(address.slice(2).toLowerCase());
    const [expiresAt, signature] = decodeAbiParameters(
      [{ type: "uint256" }, { type: "bytes" }],
      proof,
    );
    const signer = await recoverTypedDataAddress({
      domain: consentDomain,
      types: consentTypes,
      primaryType: "Consent",
      message: {
        node: namehash(name),
        accountChainId: BigInt(HEDERA.chainId),
        account: address,
        expiresAt,
      },
      signature,
    });
    return listed && signer === address && Number(expiresAt) > Date.now() / 1000;
  } catch {
    return false;
  }
}

async function readName(label: string): Promise<Named> {
  const name = `${label}.${ENS.parent}`;
  const [contextText, addressBytes, payment, endpoint] = await Promise.all([
    textOf(name, "agent-context"),
    addrOf(name, hederaCoinType),
    dataOf(name, "payment-preference"),
    textOf(name, "agent-endpoint[web]"),
  ]);
  const context = parseContext(contextText);
  const address = addressBytes.length === 42 ? getAddress(addressBytes) : null;
  const registrationKey = text(context?.registration);
  const registration = parseRegistration(registrationKey);
  // The ENS records name the testnet registry; another network has no identity to read.
  const identityRegistry = HEDERA.identityRegistry;
  const ours = identityRegistry !== null && registration?.registry === ENS.agentRegistry7930;
  const entry = (functionName: "ownerOf" | "tokenURI") =>
    hedera
      .readContract({
        address: identityRegistry!,
        abi: agentRegistry,
        functionName,
        args: [BigInt(registration!.agentId)],
      })
      .catch(() => null);
  // A name's status is written from the contract it plays, so it says nothing on another network.
  const plays = text(context?.plays);
  const elsewhere = plays !== null && plays !== `hedera:${HEDERA.network}:${HEDERA.contractId}`;
  const service = context?.kind === "service";
  const [link, owner, card, consented, payEndpoint] = await Promise.all([
    registrationKey && registration ? textOf(name, registrationKey) : "",
    ours ? entry("ownerOf") : null,
    ours ? entry("tokenURI") : null,
    address ? consentOf(name, address) : null,
    service ? textOf(name, "agent-endpoint[x402]") : "",
  ]);
  const checks: Checks = {
    linked: link !== "",
    owned: Boolean(owner && address && getAddress(owner) === address),
    consented,
    claimed: claimOf(card, name),
  };
  return {
    label,
    name,
    address,
    agentId: ours ? Number(registration.agentId) : null,
    description: text(context?.description) ?? contextText,
    status: elsewhere ? null : text(context?.status),
    bondHbar: number(context?.bondHbar),
    endpoint: endpoint || null,
    paysInHbar: payment === "0x0001000002012800",
    kind: service ? "service" : "agent",
    sells: service ? text(context.sells) : null,
    priceHbar: service ? number(context.priceHbar) : null,
    payEndpoint: payEndpoint || null,
    ...lineageOf(context),
    checks,
    verified: checks.linked && checks.owned && checks.consented !== false,
  };
}

async function readFleet() {
  const label = ENS.parent.split(".")[0]!;
  const subregistry = await sepolia.readContract({
    address: ENS.ethRegistry,
    abi: registry,
    functionName: "getSubregistry",
    args: [label],
  });
  if (subregistry === zero) return [];
  return Promise.all((await labelsUnder(subregistry)).map(readName));
}

let cached: { at: number; fleet: Named[] } = { at: 0, fleet: [] };
let pending: Promise<Named[]> | null = null;

const readNow = () => readFleet().then((fleet) => ({ at: Date.now(), fleet }));
// After two failed reads the last fleet stays, and the next read is tried again soon.
const keepLast = () => ({ at: Date.now() - cacheMs + retryMs, fleet: cached.fleet });

/** Every name under the parent with its records and checks; cached for a minute. */
export function fetchFleet() {
  if (Date.now() - cached.at < cacheMs) return Promise.resolve(cached.fleet);
  pending ??= readNow()
    .catch(readNow)
    .catch(keepLast)
    .then((next) => {
      cached = next;
      pending = null;
      return next.fleet;
    });
  return pending;
}

/** The four checks in words, in the order the site lists them. */
export const checkList = (checks: Checks) => [
  {
    ok: checks.linked,
    text: checks.linked
      ? "Its ENS name carries the link to its registry entry"
      : "Its ENS name has no link to a registry entry",
  },
  {
    ok: checks.owned,
    text: checks.owned
      ? "That registry entry is owned by the account on the name"
      : "The registry entry is not owned by the account on the name",
  },
  {
    ok: checks.consented === true,
    text:
      checks.consented === null
        ? "The account has not signed its consent yet"
        : checks.consented
          ? "The account signed its consent to be listed"
          : "The consent signature does not check out",
  },
  {
    ok: checks.claimed === true,
    text: checks.claimed
      ? "Its registry entry names this ENS name"
      : "Its registry entry does not name this ENS name yet",
  },
];

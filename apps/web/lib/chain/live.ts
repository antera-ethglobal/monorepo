import {
  type Address,
  createPublicClient,
  encodeAbiParameters,
  encodeFunctionData,
  type Hex,
  http,
  keccak256,
  parseAbi,
} from "viem";
import { syncClock } from "./clock";
import { HEDERA } from "./deployment";
import type { Named } from "./ens";
import { emptyHistory, emptyTopic, type History, readLogs, readTopic, type Topic } from "./history";

// The contract as it stands right now: the open round's deadlines, the vault, the rules, the price,
// and the connected wallet's own position, on top of the history and the names.

const abi = parseAbi([
  "function status() view returns ((uint256 roundId, uint8 phase, uint64 commitEnd, uint64 revealEnd, uint64 settleAfter, uint256 entrants, uint256 principal, uint256 tokens, uint256 nav, uint256 totalShares, uint256 heldBonds, bool running, uint256 agentCount))",
  "function config() view returns (uint256 commitSec, uint256 revealSec, uint256 horizonSec, uint256 retrySec, uint256 maxWaitSec, uint256 minBond, uint256 thresholdBps, uint256 sizeCapBps, uint256 maxPosition, uint256 firstLossBps, uint256 carryBps, uint256 maxSlippageBps, uint256 learningBps, uint256 pruneBelow, uint256 gasFloor, uint256 decideGas, uint256 settleGas, uint256 minTrade)",
  "function agents(address) view returns (bool joined, uint256 reputation)",
  "function agentAddresses() view returns (address[])",
  "function aggregator() view returns (address)",
  "function blendSec() view returns (uint256)",
  "function maxShiftBps() view returns (uint256)",
  "function entryOf(uint256, address) view returns ((bytes32 commitHash, uint256 bond, uint256 probBps, bool revealed))",
  "function pending(address) view returns (uint256)",
  "function shares(address) view returns (uint256)",
  "function worth(uint256) view returns (uint256)",
  "function join()",
  "function commit(bytes32)",
  "function reveal(uint256, bytes32)",
  "function claim()",
  "function start()",
  "function deposit()",
  "function withdraw(uint256)",
]);

const feedAbi = parseAbi([
  "function latestRoundData() view returns (uint80, int256, uint256, uint256, uint80)",
  "function getRoundData(uint80) view returns (uint80, int256, uint256, uint256, uint80)",
]);

const client = createPublicClient({ transport: http(HEDERA.rpcUrl) });
const rounds = { address: HEDERA.rounds, abi } as const;
const feed = { address: HEDERA.priceFeed, abi: feedAbi } as const;

const hbar = (tinybars: bigint) => Number(tinybars) / 1e8;
const share = (bps: bigint) => Number(bps) / 10_000;

// The public relay now and then fails a read that succeeds a moment later.
const twice = <T>(read: () => Promise<T>) => read().catch(read);

/** The contract's phase for the open round; the site's six phases are worked out from it and the clock. */
export const contractPhase = { none: 0, open: 1, decided: 2, settled: 3, voided: 4 } as const;

export type Rules = {
  sealSec: number;
  revealSec: number;
  judgeSec: number;
  waitSec: number;
  minBond: number;
  /** A final decision at or above this (or at or below one minus this) moves the vault. */
  threshold: number;
  maxTrade: number;
  minTrade: number;
  firstLoss: number;
  profitShare: number;
  /** The judge's largest correction, as a fraction. */
  judgeCap: number;
  /** Below this track record an agent can't take a seat. */
  pruneBelow: number;
};

export type Mine = {
  account: Address;
  joined: boolean;
  record: number;
  /** Its entry in the open round. */
  sealed: boolean;
  revealed: boolean;
  commitHash: Hex | null;
  bond: number;
  /** HBAR from settled rounds waiting to be collected. */
  pending: number;
  shares: number;
  /** The same in the contract's units, for withdrawing all of them exactly. */
  shareUnits: bigint;
  /** What those shares are worth in HBAR now. */
  worth: number;
  /** HBAR in the wallet. */
  wallet: number;
};

export type Snapshot = {
  roundId: number;
  phase: number;
  commitEnd: number;
  revealEnd: number;
  decideAt: number;
  settleAfter: number;
  /** Whether the contract opens the next round by itself. */
  running: boolean;
  vault: {
    hbar: number;
    usdc: number;
    /** Value of both in HBAR, as the contract prices it on SaucerSwap. */
    value: number;
    shares: number;
    /** Bonds the contract holds for the open round. */
    bonds: number;
  };
  /** Chainlink HBAR/USD and when it last printed. */
  price: { usd: number; at: number };
  rules: Rules;
  /** The judge's address, lowercase. */
  judge: string;
  /** Every joined agent's track record now, by lowercase address. */
  records: Map<string, number>;
  history: History;
  topic: Topic;
  /** The names under the ENS parent; empty until they are read, which takes longer than the rest. */
  fleet: Named[];
  fleetKnown: boolean;
  mine: Mine | null;
};

const history = emptyHistory();
const topic = emptyTopic();
let fixed: Promise<{ rules: Rules; judge: string }> | null = null;

async function readFixed() {
  const [config, judge, blendSec, maxShift] = await Promise.all([
    client.readContract({ ...rounds, functionName: "config" }),
    client.readContract({ ...rounds, functionName: "aggregator" }),
    client.readContract({ ...rounds, functionName: "blendSec" }),
    client.readContract({ ...rounds, functionName: "maxShiftBps" }),
  ]);
  const rules: Rules = {
    sealSec: Number(config[0]),
    revealSec: Number(config[1]),
    judgeSec: Number(blendSec),
    waitSec: Number(config[2]),
    minBond: hbar(config[5]),
    threshold: share(config[6]),
    maxTrade: hbar(config[8]),
    minTrade: hbar(config[17]),
    firstLoss: share(config[9]),
    profitShare: share(config[10]),
    judgeCap: share(maxShift),
    pruneBelow: share(config[13]),
  };
  return { rules, judge: judge.toLowerCase() };
}

async function readMine(account: Address, roundId: number): Promise<Mine> {
  const [info, entry, pending, shares, balance] = await Promise.all([
    client.readContract({ ...rounds, functionName: "agents", args: [account] }),
    client.readContract({ ...rounds, functionName: "entryOf", args: [BigInt(roundId), account] }),
    client.readContract({ ...rounds, functionName: "pending", args: [account] }),
    client.readContract({ ...rounds, functionName: "shares", args: [account] }),
    client.getBalance({ address: account }),
  ]);
  const worth =
    shares > 0n
      ? await client.readContract({ ...rounds, functionName: "worth", args: [shares] })
      : 0n;
  return {
    account,
    joined: info[0],
    record: share(info[1]),
    sealed: entry.bond > 0n,
    revealed: entry.revealed,
    commitHash: entry.bond > 0n ? entry.commitHash : null,
    bond: hbar(entry.bond),
    pending: hbar(pending),
    shares: hbar(shares),
    shareUnits: shares,
    worth: hbar(worth),
    // The JSON-RPC relay gives balances in weibars, 18 decimals.
    wallet: Number(balance / 10n ** 10n) / 1e8,
  };
}

const networkSec = () =>
  fetch(`${HEDERA.mirrorUrl}/blocks?limit=1&order=desc`)
    .then((res) => res.json())
    .then((body: { blocks: { timestamp: { to: string } }[] }) =>
      Number(body.blocks[0]!.timestamp.to),
    );

/**
 * Reads everything the app shows but the ENS names, which the caller adds. The history and the
 * topic grow in place between calls.
 */
export async function fetchSnapshot(
  account: Address | null,
): Promise<Omit<Snapshot, "fleet" | "fleetKnown">> {
  fixed ??= readFixed().catch((error) => {
    fixed = null;
    throw error;
  });
  const [status, price, { rules, judge }] = await Promise.all([
    twice(() => client.readContract({ ...rounds, functionName: "status" })),
    twice(() => client.readContract({ ...feed, functionName: "latestRoundData" })),
    fixed,
    readLogs(history),
    readTopic(topic).catch(() => topic),
    syncClock(networkSec),
  ]);
  const roundId = Number(status.roundId);
  const mine = account ? await readMine(account, roundId) : null;
  const records = new Map<string, number>();
  for (const round of history.rounds.values()) {
    for (const s of round.scores) records.set(s.agent, s.record);
  }
  return {
    roundId,
    phase: status.phase,
    commitEnd: Number(status.commitEnd),
    revealEnd: Number(status.revealEnd),
    decideAt: Number(status.revealEnd) + rules.judgeSec,
    settleAfter: Number(status.settleAfter),
    running: status.running,
    vault: {
      hbar: hbar(status.principal),
      usdc: Number(status.tokens) / 1e6,
      value: hbar(status.nav),
      shares: hbar(status.totalShares),
      bonds: hbar(status.heldBonds),
    },
    price: { usd: Number(price[1]) / 1e8, at: Number(price[3]) },
    rules,
    judge,
    records,
    history,
    topic,
    mine,
  };
}

/* The Chainlink feed over a stretch of time */

export type Print = { at: number; usd: number };

const prints = new Map<bigint, Print | null>();

async function printAt(id: bigint) {
  const known = prints.get(id);
  if (known !== undefined) return known;
  const print = await client
    .readContract({ ...feed, functionName: "getRoundData", args: [id] })
    .then((row) => (row[3] > 0n ? { at: Number(row[3]), usd: Number(row[1]) / 1e8 } : null))
    .catch(() => null);
  prints.set(id, print);
  return print;
}

/**
 * The feed's prints from the last one at or before `from` up to `to`, oldest first. The feed only
 * prints after a move of about half a percent, so a round sees a handful of them.
 */
export async function fetchPrints(from: number, to: number): Promise<Print[]> {
  const latest = await client.readContract({ ...feed, functionName: "latestRoundData" });
  let hi = latest[0];
  prints.set(hi, { at: Number(latest[3]), usd: Number(latest[1]) / 1e8 });
  // Step back in growing strides until a print older than `from`, then close in on the first one
  // inside the window.
  let stride = 1n;
  let lo = hi;
  while (true) {
    const print = await printAt(lo);
    if (!print || print.at <= from) break;
    hi = lo;
    lo -= stride;
    stride *= 2n;
  }
  while (hi - lo > 1n) {
    const mid = (lo + hi) / 2n;
    const print = await printAt(mid);
    if (print && print.at > from) hi = mid;
    else lo = mid;
  }
  const out: Print[] = [];
  for (let id = lo; id <= latest[0]; id += 1n) {
    const print = await printAt(id);
    if (!print) continue;
    if (print.at > to) break;
    out.push(print);
  }
  return out;
}

/* A forecast by hand: the seal is a hash of the probability and a secret from a wallet signature */

export const encodeCall = {
  join: () => encodeFunctionData({ abi, functionName: "join" }),
  commit: (hash: Hex) => encodeFunctionData({ abi, functionName: "commit", args: [hash] }),
  reveal: (bps: number, salt: Hex) =>
    encodeFunctionData({ abi, functionName: "reveal", args: [BigInt(bps), salt] }),
  claim: () => encodeFunctionData({ abi, functionName: "claim" }),
  start: () => encodeFunctionData({ abi, functionName: "start" }),
  deposit: () => encodeFunctionData({ abi, functionName: "deposit" }),
  /** Shares in the contract's units, a hundred million to a share. */
  withdraw: (shareUnits: bigint) =>
    encodeFunctionData({ abi, functionName: "withdraw", args: [shareUnits] }),
};

export function commitmentOf(roundId: number, agent: Address, bps: number, salt: Hex) {
  return keccak256(
    encodeAbiParameters(
      [{ type: "uint256" }, { type: "address" }, { type: "uint256" }, { type: "bytes32" }],
      [BigInt(roundId), agent, BigInt(bps), salt],
    ),
  );
}

/**
 * Signed by the wallet to make the round's secret, so the same wallet can reveal from any device.
 * The wording is the same as on the earlier site, so a forecast sealed there can be revealed here.
 */
export const secretMessage = (roundId: number) =>
  `antera forecast secret\ncontract ${HEDERA.contractId}\nround ${roundId}`;
export const saltOf = (signature: Hex) => keccak256(signature);

/** The probability behind a sealed hash, found by trying each one with the wallet's secret. */
export function recoverProb(roundId: number, agent: Address, salt: Hex, commitHash: Hex) {
  for (let bps = 1_000; bps <= 9_000; bps += 1) {
    if (commitmentOf(roundId, agent, bps, salt) === commitHash) return bps;
  }
  return null;
}

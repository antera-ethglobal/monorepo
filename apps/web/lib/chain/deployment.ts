// Where the product lives: the rounds contract and its records on Hedera, one deployment per
// network, and the agents' names on Sepolia ENS. These are facts about each deployment, not
// settings, so they are not env variables. The visitor picks the network with a switch, kept in a
// cookie; a change reloads the page, so every module reads the network once, when it loads.

export type Network = "testnet" | "mainnet";

export const networkCookie = "hedera-network";

type Deployment = {
  network: Network;
  label: string;
  chainId: number;
  rounds: `0x${string}`;
  contractId: string;
  topicId: string;
  priceFeed: `0x${string}`;
  decisionFeedId: string;
  /** The ERC-8004 registries; Hedera mainnet has none, so the agents have no on-chain identity there. */
  identityRegistry: `0x${string}` | null;
  identityRegistryId: string | null;
  reputationRegistryId: string | null;
  rpcUrl: string;
  mirrorUrl: string;
  explorer: string;
};

export const DEPLOYMENTS: Record<Network, Deployment> = {
  testnet: {
    network: "testnet",
    label: "Hedera testnet",
    chainId: 296,
    rounds: "0xfA7Eb751E98Bd0b7344Ef540e703D687CBB505fF",
    contractId: "0.0.11739184",
    topicId: "0.0.11745882",
    priceFeed: "0x59bC155EB6c6C415fE43255aF66EcF0523c92B4a",
    decisionFeedId: "0.0.11748695",
    identityRegistry: "0x8004A818BFB912233c491871b3d84c89A494BD9e",
    identityRegistryId: "0.0.7919997",
    reputationRegistryId: "0.0.7919998",
    rpcUrl: "https://testnet.hashio.io/api",
    mirrorUrl: "https://testnet.mirrornode.hedera.com/api/v1",
    explorer: "https://hashscan.io/testnet",
  },
  mainnet: {
    network: "mainnet",
    label: "Hedera mainnet",
    chainId: 295,
    rounds: "0x0cB28Ff763829CA1553e203e26b73fE84b822f17",
    contractId: "0.0.10979510",
    topicId: "0.0.10979511",
    priceFeed: "0xAF685FB45C12b92b5054ccb9313e135525F9b5d5",
    decisionFeedId: "0.0.10979512",
    identityRegistry: null,
    identityRegistryId: null,
    reputationRegistryId: null,
    rpcUrl: "https://mainnet.hashio.io/api",
    mirrorUrl: "https://mainnet-public.mirrornode.hedera.com/api/v1",
    explorer: "https://hashscan.io/mainnet",
  },
};

export const parseNetwork = (value: string | undefined): Network =>
  value === "mainnet" ? "mainnet" : "testnet";

/** The network this page shows: from the cookie in the browser; the server uses `cookies()` itself. */
function currentNetwork(): Network {
  if (typeof document === "undefined") return "testnet";
  const match = document.cookie.match(new RegExp(`(?:^|; )${networkCookie}=([^;]*)`));
  return parseNetwork(match?.[1]);
}

export const HEDERA = DEPLOYMENTS[currentNetwork()];

export const ENS = {
  parent: "antera.eth",
  chainId: 11155111,
  rpcUrl: "https://ethereum-sepolia-rpc.publicnode.com",
  universalResolver: "0xeEeEEEeE14D718C2B47D9923Deab1335E144EeEe",
  ethRegistry: "0xD4eBcbBdF463C9c45784603Db0dDD499BC44A8B4",
  firstBlock: 12277490n,
  /** The ERC-8004 identity registry on Hedera testnet, in ERC-7930 form, as ENSIP-25 keys name it. */
  agentRegistry7930: "0x00010000020128148004a818bfb912233c491871b3d84c89a494bd9e",
  app: "https://sepolia.app.ens.domains",
} as const;

export const explorerOf = (
  deployment: Deployment,
  kind: "contract" | "topic" | "transaction" | "account",
  id: string,
) => `${deployment.explorer}/${kind}/${id}`;

export const explorer = (kind: "contract" | "topic" | "transaction" | "account", id: string) =>
  explorerOf(HEDERA, kind, id);

/** A record on the HCS topic, found on HashScan by its consensus timestamp. */
export const recordLink = (consensusTimestamp: string) =>
  explorer("transaction", consensusTimestamp);

export const topicLink = explorer("topic", HEDERA.topicId);

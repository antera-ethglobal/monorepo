// Where the product lives: the rounds contract and its records on Hedera testnet, and the agents'
// names on Sepolia ENS. These are facts about one deployment, not settings, so they are not env
// variables.

export const HEDERA = {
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
} as const;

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

export const explorer = (kind: "contract" | "topic" | "transaction" | "account", id: string) =>
  `${HEDERA.explorer}/${kind}/${id}`;

/** A record on the HCS topic, found on HashScan by its consensus timestamp. */
export const recordLink = (consensusTimestamp: string) =>
  explorer("transaction", consensusTimestamp);

export const topicLink = explorer("topic", HEDERA.topicId);

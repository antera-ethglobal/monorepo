const path = require("node:path");
const { NETWORKS } = require("./networks");

const ROOT = path.join(__dirname, "..", "..");

// Where a network's deployment records and agent accounts live, so testnet and mainnet never overwrite each other.
function filesFor(network) {
  if (!NETWORKS[network]) throw new Error(`Unsupported network: ${network}`);
  return {
    accounts: path.join(ROOT, `.accounts.${network}.json`),
    rounds: path.join(ROOT, "deployments", `${network}-rounds.json`),
    feed: path.join(ROOT, "deployments", `${network}-feed.json`),
  };
}

// Node scripts take the network from HEDERA_NETWORK; hardhat scripts pass hre.network.name instead.
function scriptNetwork(env = process.env) {
  return (env.HEDERA_NETWORK || "testnet").trim();
}

module.exports = { filesFor, scriptNetwork };

const fs = require("node:fs");
const { loadEnv, resolveOperator } = require("../src/config/env");
const { getNetworkConfig } = require("../src/config/networks");
const { filesFor, scriptNetwork } = require("../src/config/files");
const { createGuardedTopic } = require("../src/adapters/hedera/auditBus");


async function main() {
  loadEnv();
  const net = getNetworkConfig(scriptNetwork());
  const { rounds: DEPLOYMENT, accounts: ACCOUNTS } = filesFor(net.name);
  const operator = resolveOperator(net.name);
  if (!operator) throw new Error(`HEDERA_${net.name.toUpperCase()}_ID and _KEY are required (and ALLOW_MAINNET=yes for mainnet)`);
  const accounts = JSON.parse(fs.readFileSync(ACCOUNTS, "utf8"));
  const deployment = JSON.parse(fs.readFileSync(DEPLOYMENT, "utf8"));
  const writers = [operator.key, ...Object.values(accounts).map((a) => a.key)];
  const topicId = await createGuardedTopic(net, operator, `zoebius rounds ${deployment.roundsContractId}`, writers);
  fs.writeFileSync(DEPLOYMENT, `${JSON.stringify({ ...deployment, topicId }, null, 2)}\n`);
  console.log(`Topic ${topicId}: only the operator and ${writers.length - 1} agent keys can write`);
  console.log(`${net.explorerUrl}/topic/${topicId}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});

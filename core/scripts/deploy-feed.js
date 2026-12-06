const fs = require("node:fs");
const { ethers, network } = require("hardhat");
const { loadEnv } = require("../src/config/env");
const { getNetworkConfig } = require("../src/config/networks");
const { filesFor } = require("../src/config/files");

loadEnv();


async function contractIdOf(net, address) {
  for (let tries = 0; tries < 10; tries++) {
    const res = await fetch(`${net.mirrorUrl}/contracts/${address}`);
    if (res.ok) return (await res.json()).contract_id;
    await new Promise((r) => setTimeout(r, 3000));
  }
  return null;
}

async function main() {
  const net = getNetworkConfig(network.name);
  const { rounds, feed: OUT } = filesFor(net.name);
  const deployment = JSON.parse(fs.readFileSync(rounds, "utf8"));
  const feed = await (await ethers.getContractFactory("ZoebiusFeed")).deploy(deployment.roundsAddress);
  await feed.waitForDeployment();
  const address = await feed.getAddress();
  fs.writeFileSync(OUT, `${JSON.stringify({ network: net.name, deployedAt: new Date().toISOString(), feedAddress: address, feedContractId: await contractIdOf(net, address), roundsAddress: deployment.roundsAddress }, null, 2)}\n`);
  try {
    const [id, answer, , updatedAt] = await feed.latestRoundData();
    console.log(`feed ${address}: round ${id} P(up) ${Number(answer) / 1e4} decided ${new Date(Number(updatedAt) * 1000).toISOString()}`);
  } catch {
    // A fresh rounds contract has no decided round yet, so the feed reverts with NoDecision until the first one.
    console.log(`feed ${address}: no decided round yet`);
  }
}

main().catch((err) => {
  console.error(err.shortMessage || err.message);
  process.exit(1);
});

const fs = require("node:fs");
const path = require("node:path");
const { ethers } = require("ethers");
const { loadEnv } = require("../src/config/env");
const { ROSTER, JUDGE } = require("../src/rounds/roster");
const { createNames, sepoliaWallet, HEDERA_MAINNET_COIN_TYPE } = require("../src/rounds/names");

// Adds each agent's Hedera mainnet account to its ENS name, as the address record for mainnet's
// coin type, next to the testnet one. The accounts are in deployments/mainnet-agents.json.

const DEPLOYMENTS = path.join(__dirname, "..", "deployments");
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(DEPLOYMENTS, file), "utf8"));
const log = (who, msg) => console.log(`${who.padEnd(8)} ${msg}`);

async function main() {
  loadEnv();
  const dryRun = process.argv.includes("--dry-run");
  const { agents } = readJson("mainnet-agents.json");
  const names = createNames({ deployment: readJson("sepolia-ens.json"), wallet: sepoliaWallet() });
  const entries = [...ROSTER, JUDGE].map(({ name }) => {
    if (!agents[name]) throw new Error(`no mainnet account for ${name} in deployments/mainnet-agents.json`);
    return { label: name, address: ethers.getAddress(agents[name].address) };
  });
  const result = await names.setAddresses(entries, HEDERA_MAINNET_COIN_TYPE, { dryRun });
  for (const { label, address } of entries) {
    const missing = result.missing.some((name) => name.startsWith(`${label}.`));
    log(label, `${address} ${missing ? (dryRun ? "would be set" : "set") : "up to date"}`);
  }
  for (const tx of result.sent) log("sepolia", `${tx.step} ${tx.hash} in block ${tx.block}`);
}

main().catch((error) => {
  console.error(error.shortMessage || error.message);
  process.exitCode = 1;
});

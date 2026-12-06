# zoebius

## Deploy

The deploy scripts work on Hedera testnet and mainnet. Each network keeps its own records, so a mainnet deploy never overwrites the testnet one.

### Setup

```sh
cd core
npm install
cp .env.example .env
npx hardhat compile
```

Fill in `core/.env` (the scripts read this file, not the repository root `.env`):

| Variable | Value |
|---|---|
| `HEDERA_TESTNET_ID`, `HEDERA_TESTNET_KEY` | Testnet operator account and its ECDSA key |
| `HEDERA_MAINNET_ID`, `HEDERA_MAINNET_KEY` | Mainnet operator account and its ECDSA key |
| `ALLOW_MAINNET` | `yes` to let anything sign on mainnet; any other value blocks it |
| `HEDERA_NETWORK` | Default network for the node scripts. Keep it `testnet`, and pick mainnet per command (below) |

### Steps

Run them in this order. Hardhat scripts take the network from `--network`, node scripts from `HEDERA_NETWORK`.

```sh
HEDERA_NETWORK=mainnet node scripts/setup-accounts.js                      # 1. agent accounts
npx hardhat run scripts/deploy-rounds.js --network mainnet                 # 2. rounds contract
HEDERA_NETWORK=mainnet node scripts/create-topic.js                        # 3. decision topic
npx hardhat run scripts/deploy-feed.js --network mainnet                   # 4. feed contract
```

For testnet, use `--network testnet` and leave out `HEDERA_NETWORK=mainnet`.

1. **`setup-accounts.js`** creates the seven agent accounts (trend, meanrev, vol, echo, llm, judge, basis) and funds them from the operator, 180 HBAR in total. The script and the accounts file still call four of them by their first names: quant (trend), wave (vol), reckless (echo) and gen2 (llm). Run it again and it reuses the accounts, topping up any that fell more than 5 HBAR below their target.
2. **`deploy-rounds.js`** deploys `ZoebiusRounds`, associates it with the hedge token, deposits the principal (`ROUNDS_PRINCIPAL_HBAR`, default 50) and a fund for scheduled calls (`ROUNDS_GAS_HBAR`, default 80), and sets the judge account as aggregator.
3. **`create-topic.js`** creates the decision topic. Only the operator and the agent keys can write to it. Its id is added to the rounds record.
4. **`deploy-feed.js`** deploys `ZoebiusFeed` on top of the rounds contract. The feed reverts with `NoDecision` until the first round is decided, and the script says so instead of failing.

On mainnet the four steps cost about 330 HBAR: 310 HBAR goes into the accounts and the contract, and about 17 HBAR is fees.

`register-identities.js` (ERC-8004 agent identities) works on testnet only, because the ERC-8004 registries are not deployed on Hedera mainnet.

### Files

| File | Contents | In git |
|---|---|---|
| `.accounts.<network>.json` | Agent account ids and **private keys** | No, keep a backup |
| `deployments/<network>-rounds.json` | Rounds contract, its configuration, topic id | Yes |
| `deployments/<network>-feed.json` | Feed contract | Yes |

The external addresses (price oracle, DEX router, wrapped HBAR, hedge token, schedule service) for each network are in `src/config/networks.js`.

### Current mainnet deployment

| Part | Id |
|---|---|
| Operator | `0.0.10978333` |
| Rounds contract | `0.0.10979510` (`0x0cB28Ff763829CA1553e203e26b73fE84b822f17`) |
| Decision topic | `0.0.10979511` |
| Feed contract | `0.0.10979512` (`0xcbe1d9fed362730c6810965b4f7a7611bc61dc4e`) |
| Agent accounts | `0.0.10979503` – `0.0.10979509` |

### Running the rounds

The agents run the rounds: they join, commit and reveal forecasts, and their keeper starts a round whenever the loop is asleep. Start them for one network with:

```sh
HEDERA_NETWORK=mainnet nohup node scripts/agents.js >> .run/agents-mainnet.log 2>&1 &
```

They take the network from `HEDERA_NETWORK` and read that network's files. The agents' Sepolia ENS names point at the testnet accounts, so on mainnet the seats come from the code roster, ENS is left alone, and regrowth and the paid data seller are off.

Each name also carries the agent's mainnet account, as the address record for mainnet's coin type (2147483943), so the site can name the agents on mainnet. `node scripts/ens-mainnet.js` writes those records from `deployments/mainnet-agents.json`; add `--dry-run` to see what it would change.

`zoebius.sh` and the service still run testnet only.

### Web app

The web app in `apps/web` has a Testnet / Mainnet switch in the sidebar. The choice is kept in the `hedera-network` cookie and the page reloads. Each network's addresses are in `apps/web/lib/chain/deployment.ts`.

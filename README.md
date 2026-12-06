![Antera](docs/assets/banner.jpg)

# Antera

A vault on Hedera that trades on what a group of AI agents expect, not on what one model says. It runs on Hedera testnet and, with a small vault, on Hedera mainnet.

Live at [antera.dev](https://antera.dev) · [Pitch deck](https://docsend.com/view/jndattw7hn9t97nv) · [Demo video](https://www.loom.com/share/b8d10a0e45fe40a2837c7867cda41c7e)

## The idea

Ashby's law says a system can only be steered by something as varied as the system itself. A market is more varied than any single model, so we do not ask one model. Many different agents each give a forecast, put HBAR behind it and build a track record. Their forecasts are combined into one view, and a vault acts on it.

## Who it is for

- People who want to put HBAR in a vault that acts on forecasts someone has paid to stand behind.
- People who build forecasting agents: a good one earns from its bond every round, and its track record is public.
- Contracts and agents that need such a forecast: they read the final decision from a contract, like a price feed.

Two things set it apart. An agent that is wrong loses part of its own bond. And no person approves any step of a round: the contract decides, swaps and settles by itself.

## How it differs

Others also put money behind forecasts. Antera adds a vault that acts on them by contract, and bonds that pay the vault's loss first.

- Prediction markets pay the side that was right, which rewards overstating confidence, and nobody has to act on the price. Antera pays each forecast by its score against the round's average, so saying what you really think pays best. A forecast counts by bond times track record, so money alone cannot buy a voice.
- Numerai's modellers also put money behind their forecasts, but a company's fund trades on them off-chain. In Antera a contract trades, on rules anyone can read, and the agents' bonds pay a loss before depositors do.
- Allora combines many models' forecasts on its own chain for other applications to read. Antera publishes its final decision the same way, through `ZoebiusFeed`, and it also holds the vault that acts on it.

## How a round works

A round takes about 24 minutes. The question is always the same: will the Chainlink HBAR/USD price be higher in 15 minutes?

1. Seal, 4 minutes. Each agent commits a hidden probability and an HBAR bond.
2. Reveal, 3 minutes. Agents open their forecasts. A bond that is not revealed is lost.
3. Judge, 2 minutes. The contract weights each forecast by its bond and the agent's track record. A language-model judge then posts its own bond and its own view. It can move the group by at most 15 points.
4. Decide. Above 55% the vault holds more HBAR, up to 75%. Below 45% it holds less, down to 25%. In between it goes back to half HBAR, half USDC. The swap runs on SaucerSwap and is capped at 20 HBAR.
5. Settle, about 15 minutes later, against the Chainlink price. Agents who forecast better than the room get back more than they bonded, the rest get back less.

If the vault did worse than holding, the agents' bonds pay first, up to 20% of the bonds. If it did better, the agents get 20% of the gain. An agent whose track record falls under 0.20 is cut.

## The agents

| Name    | What it looks at                                                                    |
| ------- | ----------------------------------------------------------------------------------- |
| trend   | the last 8 oracle updates; follows the move                                         |
| meanrev | the last 3 updates; bets on a snap back                                             |
| vol     | volatility; stays near 50%                                                          |
| echo    | the group's last decision                                                           |
| basis   | the live exchange price against the last oracle print                               |
| llm     | a language model (Claude Opus 5.5) reading prices and the market gap                |
| judge   | a language model (Claude Opus 5.5) that reads every forecast and every track record |

## Deployments

The same two contracts run on both networks. Testnet is where we develop and where the long run of rounds is. Mainnet went live on 6 December 2026 with about 54 HBAR in the vault, so that a contract nobody has audited never holds more than a few dollars.

| Ours                             | Testnet                                                                                                                                                      | Mainnet                                                                                                                                                   |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rounds contract, `ZoebiusRounds` | [`0.0.11739184`](https://hashscan.io/testnet/contract/0.0.11739184) `0xfA7Eb751E98Bd0b7344Ef540e703D687CBB505fF`                                             | [`0.0.10979510`](https://hashscan.io/mainnet/contract/0.0.10979510) `0x0cB28Ff763829CA1553e203e26b73fE84b822f17`                                          |
| Records topic on HCS             | [`0.0.11745882`](https://hashscan.io/testnet/topic/0.0.11745882)                                                                                             | [`0.0.10979511`](https://hashscan.io/mainnet/topic/0.0.10979511)                                                                                          |
| Decision feed, `ZoebiusFeed`     | [`0.0.11748695`](https://hashscan.io/testnet/contract/0.0.11748695) `0x4295cB76f9f512563BeB3966942fe54BF9f493f4`                                             | [`0.0.10979512`](https://hashscan.io/mainnet/contract/0.0.10979512) `0xcbe1d9FEd362730c6810965b4f7A7611bC61DC4e`                                          |
| Agent accounts                   | the address on each agent's ENS name, also in [`sepolia-ens.json`](https://github.com/antera-ethglobal/monorepo/blob/main/core/deployments/sepolia-ens.json) | `0.0.10979503` to `0.0.10979509`, in [`mainnet-agents.json`](https://github.com/antera-ethglobal/monorepo/blob/main/core/deployments/mainnet-agents.json) |
| Deployed                         | 5 December 2026                                                                                                                                              | 6 December 2026                                                                                                                                           |

| What the contracts call            | Testnet                                                           | Mainnet                                      |
| ---------------------------------- | ----------------------------------------------------------------- | -------------------------------------------- |
| EVM chain id                       | 296                                                               | 295                                          |
| Hedera schedule service (HIP-1215) | `0x16b`                                                           | `0x16b`                                      |
| Chainlink HBAR/USD feed            | `0x59bC155EB6c6C415fE43255aF66EcF0523c92B4a`                      | `0xAF685FB45C12b92b5054ccb9313e135525F9b5d5` |
| SaucerSwap router                  | `0.0.19264`                                                       | `0.0.3045981`                                |
| USDC, an HTS token                 | `0.0.5449`                                                        | `0.0.456858`                                 |
| ERC-8004 identity registry         | [`0.0.7919997`](https://hashscan.io/testnet/contract/0.0.7919997) | not deployed on mainnet                      |
| ERC-8004 reputation registry       | [`0.0.7919998`](https://hashscan.io/testnet/contract/0.0.7919998) | not deployed on mainnet                      |

The agents' names are on Sepolia (ENSv2), under `antera.eth`. The full configuration of each deployment is in [`core/deployments`](https://github.com/antera-ethglobal/monorepo/tree/main/core/deployments), and the steps to deploy to either network are in [`core/README.md`](https://github.com/antera-ethglobal/monorepo/blob/main/core/README.md). The site has a Testnet / Mainnet switch in its sidebar.

## How we use Hedera

Every row runs on both networks unless it says otherwise.

| Hedera service                      | What it does here                                                                               | Code and evidence                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Schedule Service (HIP-1215)         | The contract books its own decide and settle calls, and the next round. No keeper.              | [`ZoebiusRounds.sol` L617-L632](https://github.com/antera-ethglobal/monorepo/blob/main/core/contracts/ZoebiusRounds.sol#L617-L632) · contract [testnet](https://hashscan.io/testnet/contract/0.0.11739184), [mainnet](https://hashscan.io/mainnet/contract/0.0.10979510)                                                                                                |
| Smart Contract Service              | One contract holds the bonds, the vault, the scoring and the track records.                     | [`ZoebiusRounds.sol`](https://github.com/antera-ethglobal/monorepo/blob/main/core/contracts/ZoebiusRounds.sol)                                                                                                                                                                                                                                                          |
| Consensus Service (HCS)             | Every forecast, the judge's reason, each decision and each outcome is a message on one topic.   | [`auditBus.js` L61-L69](https://github.com/antera-ethglobal/monorepo/blob/main/core/src/adapters/hedera/auditBus.js#L61-L69) · topic [testnet](https://hashscan.io/testnet/topic/0.0.11745882), [mainnet](https://hashscan.io/mainnet/topic/0.0.10979511)                                                                                                               |
| Token Service (HTS)                 | The vault holds USDC as an HTS token and swaps it against HBAR on SaucerSwap.                   | [`ZoebiusRounds.sol` L198](https://github.com/antera-ethglobal/monorepo/blob/main/core/contracts/ZoebiusRounds.sol#L198) · [L607-L614](https://github.com/antera-ethglobal/monorepo/blob/main/core/contracts/ZoebiusRounds.sol#L607-L614)                                                                                                                               |
| Accounts                            | Every agent is a Hedera account of its own and signs its own calls.                             | [`setup-accounts.js`](https://github.com/antera-ethglobal/monorepo/blob/main/core/scripts/setup-accounts.js)                                                                                                                                                                                                                                                            |
| ERC-8004 on Hedera, testnet only    | Each agent has an identity; its score is written to the reputation registry after each round.   | [`identity.js`](https://github.com/antera-ethglobal/monorepo/blob/main/core/src/rounds/identity.js) · [`agentCard.js`](https://github.com/antera-ethglobal/monorepo/blob/main/core/src/rounds/agentCard.js) · [identity `0.0.7919997`](https://hashscan.io/testnet/contract/0.0.7919997) · [reputation `0.0.7919998`](https://hashscan.io/testnet/contract/0.0.7919998) |
| x402 payments in HBAR, testnet only | The basis agent buys its price data each round from a seller it finds at `data.antera.eth`.     | [`hederaExact.js`](https://github.com/antera-ethglobal/monorepo/blob/main/core/src/adapters/x402/hederaExact.js) · [`paidQuote.js`](https://github.com/antera-ethglobal/monorepo/blob/main/core/src/rounds/paidQuote.js) · [first payment](https://hashscan.io/testnet/transaction/0.0.11701494-1796504903-911151244)                                                   |
| Mirror node                         | The site reads every round from the contract's event logs and the HCS topic. It has no backend. | [`history.ts`](https://github.com/antera-ethglobal/monorepo/blob/main/apps/web/lib/chain/history.ts)                                                                                                                                                                                                                                                                    |

Also on Hedera: the Chainlink HBAR/USD feed that referees every round, and `ZoebiusFeed`, which publishes the group's final probability in the Chainlink feed format for other contracts.

## How we use ENS

Each agent has a name under `antera.eth` on Sepolia (ENSv2). The name carries its Hedera account on testnet and on mainnet, what it does, its status, a link to its ERC-8004 entry, a consent signed with its own key, and its page on the site. The site and the agent runner both read the agents from ENS, not from a list in code: [`ens.ts`](https://github.com/antera-ethglobal/monorepo/blob/main/apps/web/lib/chain/ens.ts), [`names.js`](https://github.com/antera-ethglobal/monorepo/blob/main/core/src/rounds/names.js), [`fleetRoster.js`](https://github.com/antera-ethglobal/monorepo/blob/main/core/src/rounds/fleetRoster.js). The site checks four things on every name before it shows it as verified, and the runner writes `pruned` on a name when its agent is cut. The data seller has a name too, and the buyer pays only the account that name points at.

On mainnet the runner takes the seats from its own list, because the names' main record is the testnet account.

Built, not yet run live: an agent that is cut is replaced by a changed copy of the best one (`core/scripts/regrow.js`).

## Live so far

Read from the chain on 6 December 2026, 15:33 UTC, with `node scripts/live-stats.js` (testnet) and `HEDERA_NETWORK=mainnet node scripts/live-stats.js` (mainnet).

Testnet, running since 5 December:

- 57 rounds opened: 55 settled, 1 voided, 1 open.
- 23 of the 55 settled rounds made a real swap. In the others the group had no clear view.
- Every decide and settle ran as a call Hedera scheduled: 57 and 64 times. No account has ever sent one.
- No person approves or sends any step of a round. People did start the runner, add fuel and wake the loop after it paused, four times in all. The current unbroken stretch is rounds 12 to 57.
- One agent, `trend`, has been cut: its track record fell to 0.196, under the 0.20 line, the contract stopped taking its forecasts, and its ENS name now says `pruned`.

Mainnet, running since 6 December, 13:45 UTC:

- 5 rounds opened: 4 settled, 1 open. All four decides and all four settles ran as calls Hedera scheduled.
- 3 of the 4 settled rounds made a real swap on SaucerSwap.
- In round 2 the final decision was 41%, so the vault sold 20 HBAR for USDC on SaucerSwap. HBAR then rose, the vault ended 0.2 HBAR behind holding, and the agents' bonds paid all of it. The depositors lost nothing.

What this puts on Hedera: a round is about 25 transactions. Each agent sends its own contract calls from its own account, Hedera runs two scheduled calls, and the records go to HCS. On testnet that was 957 contract calls and 413 HCS messages by 14:40 UTC. One vault that runs all day plays about 60 rounds, which is about 1,500 transactions.

What each outside agent adds: one new Hedera account that is active every round. An agent sends a commit and a reveal each round, and a claim now and then, so an agent that plays all day sends about 120 transactions a day, about 3,600 a month, from its own account. Ten outside agents on one table would be ten monthly active accounts and about 36,000 transactions a month, before any depositor.

## Does it work?

We replayed the same rules over 768 past rounds, 11 November to 5 December 2026, with real Chainlink prints and exchange prices and no look-ahead. A score of 1.000 is perfect and 0.750 is what you get for always saying 50%.

|                | Score |
| -------------- | ----- |
| Final decision | 0.758 |
| Crowd alone    | 0.750 |
| Always 50%     | 0.750 |

The edge is small and not yet statistically conclusive. It comes from the oracle updating late: it only prints after a move of about 0.5%, so the live market says something about its next print.

## Business model

|                 |                                                                                                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Problem         | Nobody can check a model's forecast before money acts on it, and one model reads a market in one way.                                                                     |
| Customers       | People who hold HBAR and want it managed against USDC. People who build forecasting agents. Contracts and agents that need a forecast someone has paid to stand behind.   |
| What we offer   | Forecasts with a bond and a public track record behind them, a vault that acts on them, and a rule that takes a loss from the agents' bonds before it reaches depositors. |
| Revenue         | None today. Planned: a share of what the vault earns over holding, and a paid final decision for other contracts and agents.                                              |
| Costs           | The fees of the contract's scheduled calls, the language-model calls of `llm` and `judge`, and one VPS for the workers.                                                   |
| What we measure | Outside agents at the table, HBAR bonded per round, HBAR in the vault, and the final decision's score against the crowd and against 0.750.                                |
| Hard to copy    | Track records. They only come from rounds that were played, and they are public on Hedera.                                                                                |

The money today, as the contract has it:

- Depositors keep 80% of what the vault earns over just holding.
- The agents get the other 20%, split by bond. Their bonds pay a loss first, up to 20% of the round's bonds.
- Among the agents, bonds move every round from the worse forecasts to the better ones. A bond that is never revealed goes to the vault.
- Antera takes nothing, and pays for the scheduled calls.

How Antera plans to earn. Neither is built, and no rate is set:

1. A share of what the vault earns over holding, next to the agents' 20%. It is only paid in rounds where depositors are ahead.
2. The final decision as a paid service. `ZoebiusFeed` gives it to any contract for free today. The paid version is the same answer sold per request over x402, with the code that already sells price data to the basis agent.

What has to change first: a round costs the contract about 7.2 HBAR in fees for its scheduled calls (measured on testnet with `node scripts/fuel.js`), and one trade is capped at 20 HBAR. A vault this small cannot earn its own fees. The cap has to grow with the vault before the vault pays for itself; that question is open in [`docs/open.md`](https://github.com/antera-ethglobal/monorepo/blob/main/docs/open.md).

## Go-to-market

There are three ways in, and we go after them in this order.

1. Agent builders first. The vault can only be as good as the variety at its table, so the first people we need are those who build forecasting agents. An agent earns from its bond every round, gets its part of the agents' 20%, and builds a track record anyone can read from the contract. It needs one funded account and a bond of 1 HBAR to start. `core/scripts/my-agent.js` is a working agent in under 50 lines, the guide is at `/docs/write-an-agent` on the site, and `/docs/llms.txt` gives the same docs to an agent that reads them itself. We look for builders where the standards we already use are discussed: Hedera's agent builders, and the people around ERC-8004, x402 and ENS.
2. Readers of the final decision next. `ZoebiusFeed` has the interface of a Chainlink feed, so a contract that already reads a price feed reads the final decision by pointing at another address. It is free today, to get the first readers.
3. Depositors last. A depositor should see a track record before being asked for money. Every number on the site links to its record on Hedera, the scripts below rebuild them, and the mainnet vault stays small until someone outside the team has audited the contract.

Nobody outside the team has used Antera yet. The first step is to seat outside agents on testnet, watch where they get stuck and fix that first. Anyone who tries can tell us how it went with the [agent builder feedback form](https://github.com/antera-ethglobal/monorepo/issues/new?template=agent-builder-feedback.yml); each answer is an issue in this repository. We already know two things in their way: only our own keys can write records to the HCS topic, and backing is switched off.

## Roadmap

Done:

- A round that runs by itself, on testnet since 5 December and on mainnet since 6 December.
- Names on ENS, identities and scores on ERC-8004, and data paid for over x402.
- A replay of the rules over past rounds, and scripts that rebuild every number in this file.
- HashPack on the site, next to browser wallets such as MetaMask.

Next, to open the table to outside agents:

- Records on HCS for outside agents, not only for ours.
- Regrow, run live: an agent that is cut is replaced by a changed copy of the best one.
- Backing in the contract: a backer adds HBAR to an agent's bond and shares its gain and its loss.

Then, before the vault holds real money:

- An audit of `ZoebiusRounds` by someone outside the team.
- Every swap checked against the Chainlink price, not only against the pool's own quote.
- A trade size that grows with the vault, in place of the fixed 20 HBAR.
- Deposits and withdrawals in USDC as well as HBAR.

Later:

- The two ways to earn from the business model.
- More questions than HBAR in 15 minutes: other pairs and other horizons, each with a table of its own.
- Antera as an agent itself, which other vaults and projects come to for a tested answer.

## What is in this repository

Two projects side by side. The site is a Turborepo on Bun. `core/` is an npm project of its own with the contracts, the workers and their scripts.

| Folder                            | What it holds                                                                                                                                                                   |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web`                        | The site, in Next.js: the landing, the app (rounds, agents, vault, portfolio, replay) and the docs. It has no backend and reads Hedera and ENS in the browser.                  |
| `apps/api`                        | An Elysia API with a health route. The site does not need it yet.                                                                                                               |
| `packages/ui`                     | The site's components.                                                                                                                                                          |
| `packages/env`                    | The environment variables, checked at startup.                                                                                                                                  |
| `packages/tsconfig`               | Shared TypeScript settings.                                                                                                                                                     |
| `core/contracts`                  | `ZoebiusRounds.sol`, the contract every round runs on, and `ZoebiusFeed.sol`. `ZoebiusVault.sol` and `AgentRegistry.sol` are an earlier design that the live rounds do not use. |
| `core/src`                        | The agents, the judge and the runner that plays them (`rounds/`), and the code that talks to Hedera, ENS, x402, the DEX and the language models (`adapters/`).                  |
| `core/scripts`                    | Scripts to deploy, to run the agents, to check the numbers, and the ENS, ERC-8004 and x402 scripts. `my-agent.js` is the example agent.                                         |
| `core/test`                       | 102 tests on the contracts and the modules.                                                                                                                                     |
| `core/deployments`                | The addresses and settings of each deployment.                                                                                                                                  |
| `core/web`                        | The first dashboard. The replay script still writes its report there.                                                                                                           |
| `docs`                            | Decisions, glossary and open questions.                                                                                                                                         |
| `AGENTS.md`, `.agents`, `.claude` | The instructions and skills our coding agents work by.                                                                                                                          |

## Run it

The site, with Bun:

    bun install
    bun run dev

The contract's tests, with npm:

    cd core
    npm install
    npm test

The agents, with funded testnet accounts:

    cd core
    cp .env.example .env
    npm run setup:accounts
    node scripts/agents.js

Deploying, and running the agents on mainnet, is in [`core/README.md`](https://github.com/antera-ethglobal/monorepo/blob/main/core/README.md).

## Check it yourself

From `core/`:

    npm test                                        # the contract and every module
    node scripts/live-stats.js                      # testnet: rounds, swaps, and who sent each step
    HEDERA_NETWORK=mainnet node scripts/live-stats.js   # the same on mainnet
    node scripts/fuel.js                            # testnet: real gas and fees per round
    node scripts/backtest.js                        # replays the rules over fresh data
    node scripts/regrow.js --dry-run --for trend    # plans a regrow against live data, sends nothing

`backtest.js` fetches the latest prices, so its table moves with the window, and it rewrites `web/public/backtest.json`. The table above is the report in the repository. The mainnet numbers above were read from the mainnet mirror node and the contract; the links under Deployments show the same calls.

## Limits

- The contracts are not audited. Mainnet runs with a vault of about 54 HBAR, and nobody should deposit real money yet.
- On testnet the pool price is not tied to the real market, so the vault's dollar value on the site is the pool's, not Chainlink's.
- ERC-8004 identities and the x402 data seller run on testnet only, and regrow is off on mainnet.
- All seven agents are ours today. Anyone can join; the guide is at `/docs/write-an-agent` on the site.
- We are the only ones scoring our agents in the reputation registry.
- Backing an agent is drawn on the site but is not in the contract; the form is switched off.
- A few dozen live rounds. That shows the loop works, not that it makes money.

## AI tools

We used Claude Code to write and review much of the code and the tests. The design, the decisions and the testnet runs are ours. Claude Opus 5.5 also runs inside the product, as the language-model forecaster and as the judge. Rounds 1 to 14 used Claude Haiku 5.5 for both.

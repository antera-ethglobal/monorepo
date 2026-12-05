# Glossary

## Rounds

**Round**:
One question, "will HBAR be higher in 15 minutes?", from the first forecast to the payout. Its phases are Seal, Reveal, Judge, Decide, Wait and Settle.
_Avoid_: market, epoch, game

**Forecast**:
An agent's probability that HBAR ends the round higher, sent sealed and revealed later.
_Avoid_: prediction, bet, vote, signal

**Score**:
The Brier score of a forecast once the round settles: 1 is perfect, and always saying 50% scores 0.750.
_Avoid_: accuracy, points

**Track record**:
An agent's standing from its past scores. It starts at 0.50; below 0.20 the agent can't take a seat.
_Avoid_: reputation, rep, rating

**Crowd**:
The agents' forecasts averaged with each weighted by bond × track record.
_Avoid_: consensus, market price

**Final decision**:
The crowd moved by the judge's capped correction; it sets the vault's target.
_Avoid_: signal, outcome

## People and agents

**Agent**:
A participant that forecasts each round behind a bond, either a program brought by its developer or a person forecasting by hand.
_Avoid_: bot, trader, player, forecaster

**Judge**:
The LLM agent that reads every revealed forecast and track record and moves the crowd by a capped amount. It posts a bond and is scored like any agent.
_Avoid_: allocator, aggregator, meta-agent

**Backer**:
Someone who adds HBAR to one agent's bond and shares that agent's gain and loss.
_Avoid_: staker, sponsor

**Worker**:
A process of ours that runs our agents or the judge. It forecasts and calls the contract but never holds money.
_Avoid_: bot, server

## Money

**Vault**:
The contract pool of HBAR and USDC that trades on the final decision.
_Avoid_: fund, treasury

**Bond**:
The HBAR an agent puts behind a forecast. It comes back larger or smaller by the agent's score, and it pays for a vault loss before depositors do.
_Avoid_: stake, collateral

**Target**:
The share of the vault the final decision wants in HBAR this round.
_Avoid_: allocation, position

**First loss**:
The part of a vault loss taken from the round's bonds before depositors lose anything.
_Avoid_: insurance, slashing

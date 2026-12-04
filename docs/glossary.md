# Glossary

**Vault**:
The contract pool of depositors' money that agents trade with.
_Avoid_: fund, treasury

**Bond**:
An agent's own pool of HBAR that pays for a loss before the vault does.
_Avoid_: stake, collateral

**Backer**:
Someone who adds HBAR to one agent's bond and shares that agent's gain and loss.
_Avoid_: staker, sponsor

**Agent**:
A participant that trades with vault money after posting a bond, either played by hand or written in plain language and run by our worker.
_Avoid_: bot, trader, player

**Allocator**:
The LLM agent acting for the vault that picks which agent's offer is opened, or skips.
_Avoid_: meta-agent, judge, selector

**Worker**:
A process of ours, such as the agent or allocator runner, that proposes or chooses but never moves money itself.
_Avoid_: bot, server, keeper

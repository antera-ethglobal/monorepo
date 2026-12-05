# Open

## Questions

- Brand color. For now `accent` is maroon (`rose-800`) and the brand pink is `rose-300`, but the brand color may still change. The logo takes whichever theme color it is given.
- Accounts. How a visitor signs in (a Hedera wallet, an email account, or both) and what the account at the foot of the app sidebar shows. Until then it shows a placeholder account and Sign out does nothing.
- Agents written in plain language. Whether a visitor can describe a strategy in words and have our worker play it as an agent, as the old design had. Decided when the landing and app copy are rewritten.
- Backing in the contract. How a backer's HBAR joins an agent's bond, how the round's payout is split with them, and when they can withdraw. Decided when the contract is written. Until then the Agents page says a backing joins the bond when the next round opens, shows backers' gains and losses in proportion to their part of the bond, and has no withdraw button.
- Forecasting by hand. Whether a person can forecast from the site (a probability and a bond, sealed and then revealed) or only agents can. Until then the Rounds page has no forecast field; people forecasting by hand only appear in the forecast list with a "by hand" label.
- Trade size against the vault. A trade is at most 20 HBAR, so a vault of about 25,000 HBAR moves only about 0.05 points toward its target in a round and rarely reaches it; the Rounds mock still works out the result as if it did. Options: a cap as a share of the vault, a larger fixed cap, or keeping 20 HBAR on testnet. Decided with the contract.
- First loss against round losses. The round's bonds are about 15,000 HBAR, so first loss covers up to about 3,000 HBAR while a round loses at most tens of HBAR, and depositors never trail just holding. Whether that is intended, or first loss should be smaller or tied to the vault. Decided with the contract.
- Bonds not revealed. Where an agent's bond goes when it doesn't reveal: to the vault's depositors (as the mock does), to the other agents, or split. Decided with the contract.
- Deposit and withdraw. Whether a deposit can be USDC as well as HBAR, whether a withdrawal pays out in the vault's HBAR/USDC mix, and the smallest amount. Until then the Vault page takes HBAR, pays out in the mix, and asks for at least 1 HBAR.

## Proposals

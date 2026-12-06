# Open

## Questions

- Brand color. For now `accent` is maroon (`rose-800`) and the brand pink is `rose-300`, but the brand color may still change. The logo takes whichever theme color it is given.
- Accounts. Whether a visitor can also sign in with an email account, and whether HashPack accounts with an ED25519 key should work. For now the account at the foot of the app sidebar is a browser wallet (MetaMask or another EIP-1193 wallet) or HashPack, paired over WalletConnect. The site sends EVM transactions, which HashPack signs only for accounts with an ECDSA key; ED25519 accounts would need Hedera's own transactions and its SDK in the browser.
- Agents written in plain language. Whether a visitor can describe a strategy in words and have our worker play it as an agent, as the old design had. Decided when the landing and app copy are rewritten.
- Backing in the contract. How a backer's HBAR joins an agent's bond, how the round's payout is split with them, and when they can withdraw. The deployed contract has no backing. Until it does, the backing form in an agent's sheet is switched off and says so, and the Agents and Portfolio pages show no backers.
- Forecasting by hand. The contract lets any wallet forecast, and the Rounds page has a small form for it in the rail (a probability and a bond, sealed and then revealed). Whether it becomes a way in of its own on the landing is open.
- Trade size against the vault. A trade is at most 20 HBAR, so a vault of about 25,000 HBAR moves only about 0.05 points toward its target in a round and rarely reaches it; the Rounds mock still works out the result as if it did. Options: a cap as a share of the vault, a larger fixed cap, or keeping 20 HBAR on testnet. Decided with the contract.
- First loss against round losses. The round's bonds are about 15,000 HBAR, so first loss covers up to about 3,000 HBAR while a round loses at most tens of HBAR, and depositors never trail just holding. Whether that is intended, or first loss should be smaller or tied to the vault. Decided with the contract.
- Deposit and withdraw. The contract takes HBAR only and pays a withdrawal in HBAR, selling the USDC part on SaucerSwap. Whether a deposit can be USDC as well, and whether a withdrawal should pay out in the vault's mix, is open.
- Signal and collateral. The landing now says "signal" for a forecast and "collateral" for a bond ("A signal is worth what its sender will lose"), while the glossary lists both under _Avoid_. Either the glossary allows them on the landing, or the landing goes back to forecast and bond.

## Proposals

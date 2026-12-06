# Web

## Four wallet actions

Besides reading the app, a visitor with a wallet can deposit into the vault, back an agent, forecast a round by hand, and bring an agent of their own.

## UI stack

Components live in `packages/ui`, built on Base UI and styled with Tailwind v4. The package exports source, with no build step. Variants are written with cva. Icons come from Remix Icon, re-exported as `@repo/ui/icons` so the set is chosen in one place; use the `-Line` icons, and the `-Fill` twin for a selected or active state. oxfmt sorts Tailwind classes, including those inside `cn()` and `cva()`. Test pages sit under `apps/web/app/dev/` and only open in development. Text and numbers that change in place (countdowns, prices, phase names) morph with Torph (MIT), re-exported as `@repo/ui/text-morph`.

## Logo

The logo (laurel-crowned bust and the Bluu Next wordmark) is the `Logo` component in `apps/web/components/logo.tsx`. It has no color of its own and takes the text color (`currentColor`), so each place picks one of the theme colors. `LogoMark` is the bust alone; the lettering's path and crop are exported for places that draw it themselves, like the footer.

## Typography

Titles use Gambetta (`font-serif`), body text Inter (`font-sans`), addresses and hashes Geist Mono (`font-mono`). Bluu Next stays in the logo SVG only. Text is set with one `type-*` class per role (`type-display` to `type-title-3` in Gambetta, `type-heading-lg` to `type-label` in Inter, so the dashboard can use sans headings), which sets family, size, line height, tracking and weight together. Body text is 15px for a tighter, more editorial look. Gambetta is free from Fontshare, but its license forbids distributing the files through a public repository, so it loads from Fontshare's CDN instead of `next/font`.
Rejected: Klim's Family (paid) and the Google Fonts serifs, which looked weaker next to the logo.

## Colors

Light theme only. Colors come in two layers. Raw scales are named after the color (`neutral`, `rose`, `green`, `red`, `amber`), each with steps 50 to 800; Tailwind's own palette is switched off. Semantic colors are named after their job (`canvas`, `surface`, `fg`, `fg-muted`, `border`, `border-strong`, `accent`, `success`, `danger`, `warning` and their `-soft` backgrounds) and point at a raw step. `border` is for dividers; `border-strong` outlines controls such as buttons, which need a firmer edge. Components use the semantic names, so a raw color like amber can also be used without meaning a warning, and changing the brand only changes what `accent` points at.

## Borders

A component's outline (button, input, card) is an inset ring, a `box-shadow` (`inset-ring inset-ring-border-strong`), not a `border`: it takes no space, so an outlined button is the same size as a filled one, and it can be stacked with other shadows. Windows high-contrast mode (`forced-colors`) removes shadows, so these components add `forced-colors:border` to keep a visible edge there. Lines that divide content (between rows, under a header) stay real borders.

## Icons

Remix Icon (`@remixicon/react`): geometric, with a stroke weight that matches 15px Inter and stays clear at 16px, and a filled twin for every icon. Its own license (Remix Icon License 1.0) allows free use in the app with no attribution, but forbids using its icons as a logo or brand mark and redistributing them as an icon set.
Rejected: Lucide (too faint at 16px, weak vault icon), Phosphor (softer but faint at its regular weight). Hugeicons, Iconoir, Fluent and Material Symbols were listed but not tried.

## Button

Buttons are pills, compact and quiet in the style of agora.xyz. Variants are `primary` (dark neutral fill, so it never looks like `danger`), `secondary` (`border-strong` ring on `surface`, background tint on hover), `ghost` (tint on hover) and `danger`; sizes `sm` (32px) and `md` (36px). `fill` takes any CSS color for the primary background; the text turns black or white from the fill's lightness and hover is derived from it. Maroon stays the brand color for small touches (focus ring, links) rather than the default button fill. `iconOnly` makes a round button, which needs an `aria-label`. Icons are 16px and go in `startIcon` or `endIcon`, not in the children: an icon looks lighter than text, so its side gets 4px less padding for optical balance, and CSS can't tell which side of the text an SVG child is on. `loading` disables the button but keeps it focusable and unfaded, and swaps the label for a spinner without changing the width. Keyboard focus shows a 2px `accent` ring with a gap. Pressing shrinks it to 0.98 over 150ms ease-out; not when disabled or loading, and not with reduced motion.

## Landing hero

The landing hero is a soft pink band (`rose-100` with a faint print grain) at 76% of the screen height, so the top of "How it works" shows under it on a laptop screen, holding the header and centred copy in maroon, with no illustration beside it. Along its bottom grows an ivy drawn in a canvas (`apps/web/components/ivy.tsx`): stems grown with space colonization and strong momentum, so they run long and wind like a vine instead of bushing out; three depth planes in soft pinks, lighter and taller at the back; hand-drawn rendering with a wavering line, varying stroke weight and a slightly different, lopsided leaf every time. It is taller at the sides and low under the text. It grows in once in about 1.5 seconds, then only the front plane sways from root to tip while the tendrils coil and uncoil; the back planes are drawn once and reused. With reduced motion it is drawn finished and still, and it stops drawing while off screen. The heading (Gambetta at 500 here), copy and buttons come into focus on load, each starting 150 ms after the one above so they overlap: each leans slightly toward the viewer (`rotateX(-20deg)` around its bottom edge) and stands up while fading in from a 4 px blur and 96% scale, all over 1.3 s on an expo-out curve, CSS only; with reduced motion they only fade in.
Rejected: rule-based stems and leaves, separate twisted strands, a single horizontal vine, wall, garland and ground-cover layouts (all looked machine-made); a blur on the back plane and the grain as a blended overlay (too heavy per frame); a 30 fps idle cap (stuttered on 120 Hz screens).

## Footer

The footer is a maroon slab (`rose-800`): the bust (`LogoMark`) above a closing line in Gambetta on the left, two link columns on the right (Explore: the page sections and Docs; Network: GitHub, Hedera and the contracts on HashScan, opening in a new tab), a faint divider, the testnet and audit warning with the copyright, and at the bottom the lettering "antera" across the full width, cut by the bottom edge and filled with a gradient that fades into the maroon so it stays in the background.
Rejected: a quiet light footer with columns (forgettable), a pink band with hanging ivy mirroring the hero (too much weight at both ends), and the full logo with the bust as the large bottom mark (pulled the eye away from the content).

## FAQ

The landing FAQ sits between the hero and the footer, on the plain canvas, in two columns modelled on aave.com and beside.com: on the left a Gambetta heading ("Before you deposit"), a line of copy and a secondary button to the docs, staying in view while the list scrolls; on the right the questions, set in Gambetta (`type-title-3`) with Inter answers. Only one question is open at a time and the first starts open. Closed questions sit between hairlines (as on Aave); the open one becomes a card with a faint neutral tint (`fg/5`, as on Beside) and 12px corners and the hairlines next to it fade out. The maroon plus turns 45° into a cross, and the answer opens with its height and opacity over 300 ms on an expo-like ease-out; with reduced motion it opens at once. The accordion is `Accordion` and `AccordionItem` in `packages/ui` (Base UI), the section is `apps/web/components/faq.tsx`. The answers are drafted from these decisions and the glossary.

## How it works

The landing's "How it works" sits between the hero and the FAQ and explains the product with one drawing instead of a list of steps: an example round, filmed (`apps/web/components/how-it-works.tsx`, the drawing in `round-scene.tsx`). On a soft pink panel (`rose-50` with the hero's grain) the agents on the left send their bonds to a ring in the middle, which becomes the crowd and then the final decision; the judge sits above it, the vault and the Chainlink price to the right, and a dotted route brings the bonds back. The round loops through its six phases in 20 seconds. The camera opens on the whole picture, moves in on the part each phase is about and pulls back at Settle; every shot holds its subject and that subject's label whole and leaves the neighbours out, and the parts a phase is not about are dimmed. Under the frame a Gambetta title and one line say what is happening, beside a bar per phase that fills while the phase runs; picking a phase takes the round there. The round stops while the pointer or the keyboard is on the bars and while it is off screen. Values roll from one to the next instead of blinking, a stop swells when something lands on it, and the vault's level rises a little past its target and settles under a moving surface. On a narrow screen there is no camera: the round is drawn top to bottom on a canvas of its own, so the labels stay readable. With reduced motion nothing plays: the round shows its end, and picking a phase shows that phase finished.
Rejected: a numbered grid of the six phases, a clickable round clock and a scrolling example card (too much text, they read like documentation); the same route with no narration, drawn as dots, as ribbons sized by weight or as a ring (they did not say what was happening); a balance scale and three small product scenes (liked, but for other places); the narration as a list beside the drawing or under a frame that does not move (less alive).

## Ways in

The landing's "Ways in" (`#ways-in`, `apps/web/components/ways-in.tsx`) sits between "How it works" and the FAQ and shows the three ways to take part under one centred title ("Where do you come in?", Gambetta 500, with no label or copy) as three cards: Deposit into the vault (to `/app/vault`), Back an agent (to `/app/agents`) and Write an agent (to `/app/build`). Each card is a small product scene on a pink panel (`rose-100` with the hero's grain), looping in 8 seconds, over a Gambetta title, one line and a link, the links on one line across the cards: a deposit landing above the vault as it moves to the round's target; a backer's HBAR joining an agent's bond, which grows when the round settles; sealed forecasts opening, the visitor's own agent first. The scenes are the "Tiles" direction that was liked but turned down for "How it works". They are plain CSS animations with no script; reduced motion shows each scene finished. Forecasting by hand is not a card while it is an open question.

## Safety

The landing's "Safety" (`#safety`, `apps/web/components/safety.tsx`) sits between "Ways in" and the FAQ, straight on the page with no panel around it. Under the title "Built to lose small" it states three limits as large maroon Gambetta figures with a label and a line each, divided by hairlines: first loss 20%, vault range 25–75% (with the 20 HBAR trade limit), judge's reach 15 points. Each has a small icon in a pink circle beside its label (shield, safe, scales) and, under the figure, a thin line showing how much of the whole the limit is. No motion. Each limit ends on a link to its docs page (`/docs/profit-and-first-loss`, `/docs/the-vault`, `/docs/the-judge`), the links on one line. That it is not safe for real money yet (testnet, contracts not audited) is said in the FAQ's last answer, not here.
Rejected: the same three scene cards as "Ways in" (it read as a copy of the section above it); the figures inside one large maroon panel (the figures were fine on their own, the panel was only a big card around them); a closing line under the figures saying it is not safe for real money yet.

## App shell

The app under `/app` sits in one frame (`apps/web/components/app-shell.tsx`): a light grey page (`neutral-100`) with a sidebar on the left and the page on a white sheet that is rounded only at the top and runs off the bottom edge. The page scrolls as a whole, so the wheel works over the sidebar too, while the sidebar stays pinned to the viewport; it never rubber-bands past its edges. The sidebar holds the logo, the pages (Overview, Vault, Rounds, Portfolio, Agents), Docs, a white card leading to Build an agent and the account at the foot. The account is the visitor's browser wallet on Hedera testnet: without one it reads "Connect wallet" and connects it, with one it opens a menu (`Menu` in `packages/ui`) with the balance, the address and its HashScan page. The active page is a white pill with a soft shadow. Page icons: dashboard (Overview), bank (Vault), timer (Rounds), briefcase (Portfolio), robot (Agents).
The sidebar folds to a 64 px rail of icons. The mark, the icons and the avatar never move between the two states; only the width animates, opening in 280 ms and closing in 220 ms on a drawer curve (`cubic-bezier(0.32, 0.72, 0, 1)`). The sidebar clips its content, so the width itself reveals the labels; on top of that they fade in from 50 ms and out in 100 ms, with no waiting that would leave the sidebar empty. The card and Docs have no folded form: they fade and settle from 97% scale toward their corner the same way, at a fixed width so their text never rewraps, and turn invisible while folded. All of it is transitions, so a toggle in mid-flight carries on from where things are. Hiding the card sinks it 12 px toward the account while it shrinks to 95% and fades, in 150 ms; once closed it stays closed (an `agent-card` cookie). Folded, the mark turns into the expand button on hover. The fold is kept in a `sidebar` cookie that the server reads, so a reload draws the sidebar at its width with nothing animating in. On small screens the sidebar becomes a drawer behind a menu button.
Rejected: a dense tool layout with a white sidebar and hairlines (weakest brand), a maroon sidebar (pulled the eye from the content), the sheet on the landing's pink paper (the app should be white), an all-white frame with only a hairline around the sheet (the sheet's edge got lost).

## App pages

The menu has five pages, in this order: Overview, Vault, Rounds, Portfolio and Agents. Build an agent (`/app/build`, from the sidebar card) and Simulation (`/app/simulation`, linked from Overview and the landing) are pages outside the menu.

- Overview (`/app`) answers "is it running, is it working, what can I do": a status strip (round, phase, countdown, agents, HCS records), a short card for this round (question, phase, countdown, crowd, and one action that follows the visitor's state: connect, forecast, reveal, waiting for the result, or when the next round opens), Who forecasts better, the vault and the top three agents, each opening its page.
- Vault (`/app/vault`) is the shared pool, the same for everyone: its value against just holding over time, what it holds against this round's target, gain or loss per round, and the visitor's share. Deposit and Withdraw open dialogs and are locked during Wait. The vault's rules live in Docs, and its trades on the rounds.
- Rounds (`/app/rounds`) shows the live round on top and past rounds below; see "Rounds page". A past round opens the same view at `/app/rounds/[n]` with its payouts and its HCS timeline, since a live round is only a round that has not ended.
- Portfolio (`/app/portfolio`) is only the visitor's own money and forecasts: total value and gain or loss split by vault, backings and forecasts, forecasts to reveal, vault share, backings and forecast history. Apart from revealing, it links to where each thing is changed.
- Agents (`/app/agents`) has the judge in a card of its own above a table of every agent, people forecasting by hand included with a "by hand" label. A row opens a panel with the agent's record and the only place to back it.
- Build an agent (`/app/build`) names the four calls a round asks of an agent and leads to the two developer pages in the docs.
- Simulation (`/app/simulation`) shows the contract's rules replayed over past rounds on real prices: the final decision, the crowd and a stand-in for the judge against always saying 50%, and each agent's track record over the replay.

Rejected: separate Live round and agent pages (ten pages felt crowded and repeated each other); the visitor's own forecasts in a panel from the account (too much to follow once backing came in); a separate next-step card on Overview (it repeated this round's card); a mini forecast field on Overview (it would copy Rounds); a list of the vault's trades on Vault (each round already shows its trade).

## Page header

Every page under `/app` opens with the same bar (`apps/web/components/page-header.tsx`): the page's name in Inter (`type-body-lg` at weight 500, 17 px; 15 px felt small and 20 px too big) on a 56 px bar with no line under it, so its middle lines up with the sidebar's logo row. A page below a menu page names that page first, as a link back ("Rounds / Round #1284"). A page's own buttons, when it needs any, sit on the right of the bar as small buttons.
Rejected: a compact serif title row with actions and status, a large editorial serif title, and a bar that the large title condenses into on scroll (all too much for a header); a hairline under the bar; a back arrow before the page above.

## Rounds page

`/app/rounds` (`apps/web/components/rounds/`) is a calm ledger with a round rail, and it shows little on purpose: what isn't needed at a glance sits behind a hover.

- One quiet line on top for all rounds: rounds settled, how often the crowd was right, the vault against just holding HBAR.
- The live round: its number, the question, then four large numbers that change with the phase. In Wait they are the final decision, the vault target, the price against the entry and the time left; in Seal the forecasts sealed, the HBAR bonded, when the judge reads and the time left; in Settle the outcome, the vault against holding, the bonds paid back and the next round.
- The agents table: agent, bond, forecast (a percentage with a dot on a 0–100% line) and one result column, which is what each bond would gain or lose if the round ended now (from Judge to Wait) or what it gained or lost (Settle). Track record, weight, seal and reveal details and the score show when a row is hovered. Two totals rows close it: the crowd and the final decision.
- Then the judge's reasoning with a link to its HCS record (its model, bond and record on hover), and the last five rounds: round, outcome, whether the crowd was right, the vault against holding.
- A rail on the right, pinned while the page scrolls: the six phases with the time left on the current one, the Chainlink price with the entry line, and three rows on how the vault decided (crowd, judge, final decision and target).
  Green and red only mark money gained or lost and the price against the entry; everything else is neutral. Numbers are Inter with tabular figures. The page runs on the contract (`live.ts`): the open round is redrawn as the clock and the chain move. Under the rail's three rows a visitor with a wallet can forecast by hand: seal a probability with a bond, reveal it and collect what came back.
  Rejected, from fifteen variants: a price-first hero, a dark trading panel, a vertical log of the phases, swimlanes per agent, a balance beam of forecasts, a column chart of weights, money-first desks, a bank-statement sentence and a two-axes chart (each either too much at once or too much like a landing page); card-per-section dashboards with large summary rows and explanation lines under every number (too busy to read).
- A past round (`/app/rounds/[n]`, `past.ts`) is the same view, settled: no all-rounds line, and its fourth number is when it settled. It adds Payouts, two short ledgers (the bonds: agents, the judge and the profit share or first loss; the vault: against holding, the profit share or first loss, bonds not revealed, and what depositors got), and Records, the round's records in order, each linking to its record on HCS, or to its transaction where the step has no record there (a seal); seals and reveals are one line each that opens to a line per agent. The live round's own number goes back to `/app/rounds`, and an unknown one is not found.

## Agents page

`/app/agents` (`apps/web/components/agents/`) puts the standings first and keeps each agent's details in a side sheet; the sheet is the only place to back an agent.

- On top, the judge in a card of its own: its model, its reasoning on HCS, track record with a small line, bond, how far it may move the crowd and what its bond made since the first round. It opens nothing, since the judge can't be backed.
- Then the standings in a fixed order by track record, with no sorting: the top three as large Gambetta entries side by side (stacked on a phone), and ranks 4 and below as a ledger with track record, bond, backers and what its bonds made since the first round. People forecasting by hand carry a "by hand" label, and an agent whose track record fell under 0.20 a "cut" label.
- An entry or a row opens a `Sheet` (`packages/ui`, on Base UI's Dialog) from the right, 280 ms in and 220 ms out on the sidebar's curve, full screen on a phone. It holds who the agent is, track record, weight, rounds played and what its bonds made, its ENS name with the four checks the site makes on it, its ERC-8004 id and its status on ENS, the bond split between its owner and its backers, and its last ten rounds, each linking to the round. The backing form is pinned at its foot, switched off until backing is in the contract.
- Under the standings, the services the agents pay for: ENS names that sell something to agents over x402, with what they sell and the price.
- Green and red only mark money gained or lost. The agents are the names under `antera.eth` on ENS and everyone else who has forecast; the numbers come from the contract, so an agent's rounds match `/app/rounds/[n]`.
  Rejected, from five variants: the ledger and sheet alone, rows that unfold in place (the list jumps), the standings with a centred dialog, and a list beside a fixed detail (cramped, two pages on a phone).

## Vault page

`/app/vault` (`apps/web/components/vault/`) leads with the vault's mix: what it holds against the range it stays in and this round's target, with the visitor's share beside it.

- On top, one bar from all HBAR to all USDC: the pink part is what the vault holds in HBAR, the hatched ends are where it never goes (under 25% or over 75% HBAR), the maroon line is the target from Decide on, and a dashed arrow shows which way the round's trade moves it. Above the bar are the two shares with their amounts; under it are "Now" with the trade and one line on what the round is doing.
- Beside it, the visitor's share in HBAR, their part of the vault and their gain (details on hover), with Deposit and Withdraw, both locked during Wait with the time they open again. Without a wallet it offers to connect one.
- Below, three rows: the value with the share price, the vault against holding since the first round as a small line, and the result per round as bars for the last ten settled rounds, each linking to its round. The open round has no result until it settles, since only the contract can work it out.
- Deposit and Withdraw open a `Dialog` (`packages/ui`, on Base UI's Dialog), centred, rising 8 px in 220 ms and leaving in 150 ms; reduced motion only fades it. It checks the amount and shows what the visitor gets and their share after, then sends the deposit or the withdrawal from the visitor's wallet.
- Green and red only mark money gained or lost. The page runs on the contract, so the target, the trade and each round's result match `/app/rounds` and `/app/rounds/[n]`. The vault is valued as the contract values it, at the SaucerSwap pool's own price, which on testnet is not Chainlink's.
  Rejected, from four variants: one large value-against-holding chart leading, a per-round ledger with the share and actions in a pinned rail, and one time axis where hovering a round drives every number.

## Portfolio page

`/app/portfolio` (`apps/web/components/portfolio/`) leads with one drawing: the visitor's value over time, stacked by where it sits.

- On top, "Your money in Antera" in the Vault page's style: the total in HBAR and the gain or loss over the chosen range. "All activity" sits beside the title.
- Under it, a stacked area per source (vault share in pink, backings in grey, forecast bonds in maroon) with a 2 px gap between bands and the total as a line on top, for Today, 7 days and All, a point per settled round since the visitor's first deposit or forecast. A pointer or the arrow keys read one point.
- In Reveal, a quiet line reveals a sealed forecast in place, the only thing changed on this page. Three rows, one per source, double as the legend and link to where each is changed; a backing links to that agent's sheet at `/app/agents?agent=<name>`, which shows the visitor's part of the bond.
- "All activity" opens a `Sheet` with everything the visitor did and made or lost, grouped by day and filtered by kind. A visitor with nothing yet, or with no wallet connected, sees an empty chart that says what will show there, with a button to connect a wallet.
- Green and red only mark money gained or lost. The page is the connected wallet's own record on the contract: its deposits, withdrawals, forecasts by hand and what it collected. The contract keeps no share price over time, so past points value the vault share at today's price. Backings stay in the legend at zero until backing is in the contract.
  Rejected, from four variants: one total and a chronological history, a ledger per kind (vault, backings, forecasts), and the live round's stake leading with tabs below.

## Docs

The docs at `/docs` explain the product in fifteen pages. Thirteen are for depositors and backers: Overview and Antera 101; The round, Forecasts, The crowd and The judge; The vault, Bonds and payouts, and Profit and first loss; Parameters, Network and records, Glossary and Risks. They are written from these decisions and the glossary, and say nothing those don't. Two are for developers, written from the deployed contract: Write an agent (the calls a round asks for, how a bond is paid, the example agent) and Names and payments (the agents' ENS names and how to check them, the ERC-8004 registries, paying for data over x402). Open questions get no page.

The layout is three columns on the plain canvas, with aave.com/docs as the reference for the skeleton only: a bar on top (logo, a "Docs" label, search, Launch app), the menu on the left with group names and the current page in maroon, the article in a 680px column, and on the right the page's sections with the one being read marked. Titles are Gambetta, the text is Inter at 17px. Below the wide layout the right column goes and its tools move under the title; on small screens the menu is a drawer. Every section heading has an address, and a button beside it copies the link. Each page ends with the pages before and after it.

Each page's text is an MDX file in `apps/web/content/docs/`, named after its address, so the wording can be edited without touching code; the menu, with each page's title and one-line summary, is `apps/web/components/docs/pages.ts`. MDX is compiled by `@next/mdx` with `remark-gfm` for tables. A page can use three components of its own: `Callout`, `Cards` (links to other pages) and `VaultRange` (the vault's range drawn). The same files are served as plain Markdown at `/docs/md/<page>.md`, listed for LLMs in `/docs/llms.txt`, and "Copy for LLMs" copies that Markdown. Search (`⌘K`) covers page titles and section headings, built from the files, with no search service.
Rejected: "Book", every page a chapter under the hero's pink band with large serif text (too much height, fewer lines on screen); "Sheet", the docs inside the app's grey frame with Inter headings (least of the brand, and it does not invite reading); text written as TSX (hard to edit, and no Markdown to hand to an LLM).

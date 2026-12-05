# Web

## Four wallet actions

Besides reading the dashboard, a visitor with a wallet can deposit into the vault, back an agent, play as an agent by hand, and write an agent in plain language.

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

The landing hero is a soft pink band (`rose-100` with a faint print grain) at 80% of the screen height, holding the header and centred copy in maroon, with no illustration beside it. Along its bottom grows an ivy drawn in a canvas (`apps/web/components/ivy.tsx`): stems grown with space colonization and strong momentum, so they run long and wind like a vine instead of bushing out; three depth planes in soft pinks, lighter and taller at the back; hand-drawn rendering with a wavering line, varying stroke weight and a slightly different, lopsided leaf every time. It is taller at the sides and low under the text. It grows in once in about 1.5 seconds, then only the front plane sways from root to tip while the tendrils coil and uncoil; the back planes are drawn once and reused. With reduced motion it is drawn finished and still, and it stops drawing while off screen. The heading (Gambetta at 500 here), copy and buttons come into focus on load, each starting 150 ms after the one above so they overlap: each leans slightly toward the viewer (`rotateX(-20deg)` around its bottom edge) and stands up while fading in from a 4 px blur and 96% scale, all over 1.3 s on an expo-out curve, CSS only; with reduced motion they only fade in.
Rejected: rule-based stems and leaves, separate twisted strands, a single horizontal vine, wall, garland and ground-cover layouts (all looked machine-made); a blur on the back plane and the grain as a blended overlay (too heavy per frame); a 30 fps idle cap (stuttered on 120 Hz screens).

## Footer

The footer is a maroon slab (`rose-800`): the bust (`LogoMark`) above a closing line in Gambetta on the left, two link columns on the right (Explore: the page sections and Docs; Network: GitHub, Hedera and the contracts on HashScan, opening in a new tab), a faint divider, the testnet and audit warning with the copyright, and at the bottom the lettering "antera" across the full width, cut by the bottom edge and filled with a gradient that fades into the maroon so it stays in the background.
Rejected: a quiet light footer with columns (forgettable), a pink band with hanging ivy mirroring the hero (too much weight at both ends), and the full logo with the bust as the large bottom mark (pulled the eye away from the content).

## FAQ

The landing FAQ sits between the hero and the footer, on the plain canvas, in two columns modelled on aave.com and beside.com: on the left a Gambetta heading ("Before you deposit"), a line of copy and a secondary button to the docs, staying in view while the list scrolls; on the right the questions, set in Gambetta (`type-title-3`) with Inter answers. Only one question is open at a time and the first starts open. Closed questions sit between hairlines (as on Aave); the open one becomes a card with a faint neutral tint (`fg/5`, as on Beside) and 12px corners and the hairlines next to it fade out. The maroon plus turns 45° into a cross, and the answer opens with its height and opacity over 300 ms on an expo-like ease-out; with reduced motion it opens at once. The accordion is `Accordion` and `AccordionItem` in `packages/ui` (Base UI), the section is `apps/web/components/faq.tsx`. The answers are drafted from these decisions and the glossary.

## App shell

The app under `/app` sits in one frame (`apps/web/components/app-shell.tsx`): a light grey page (`neutral-100`) with a sidebar on the left and the page on a white sheet that is rounded only at the top and runs off the bottom edge. The page scrolls as a whole, so the wheel works over the sidebar too, while the sidebar stays pinned to the viewport; it never rubber-bands past its edges. The sidebar holds the logo, the pages (Vault, Positions, Agents, My bonds), Docs, a white "Write an agent" card and the account at the foot, which opens a menu (`Menu` in `packages/ui`). Connecting a wallet or creating an account is a page of its own, not a button in the frame. The active page is a white pill with a soft shadow. Page icons: bank (Vault), stack (Positions), robot (Agents), hand with coin (My bonds).
The sidebar folds to a 64 px rail of icons. The mark, the icons and the avatar never move between the two states; only the width animates, opening in 280 ms and closing in 220 ms on a drawer curve (`cubic-bezier(0.32, 0.72, 0, 1)`). The sidebar clips its content, so the width itself reveals the labels; on top of that they fade in from 50 ms and out in 100 ms, with no waiting that would leave the sidebar empty. The card and Docs have no folded form: they fade and settle from 97% scale toward their corner the same way, at a fixed width so their text never rewraps, and turn invisible while folded. All of it is transitions, so a toggle in mid-flight carries on from where things are. Hiding the card sinks it 12 px toward the account while it shrinks to 95% and fades, in 150 ms; once closed it stays closed (an `agent-card` cookie). Folded, the mark turns into the expand button on hover. The fold is kept in a `sidebar` cookie that the server reads, so a reload draws the sidebar at its width with nothing animating in. On small screens the sidebar becomes a drawer behind a menu button.
Rejected: a dense tool layout with a white sidebar and hairlines (weakest brand), a maroon sidebar (pulled the eye from the content), the sheet on the landing's pink paper (the app should be white), an all-white frame with only a hairline around the sheet (the sheet's edge got lost).

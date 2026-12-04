# Web

## Four wallet actions

Besides reading the dashboard, a visitor with a wallet can deposit into the vault, back an agent, play as an agent by hand, and write an agent in plain language.

## UI stack

Components live in `packages/ui`, built on Base UI and styled with Tailwind v4. The package exports source, with no build step. Variants are written with cva. Icons come from Remix Icon, re-exported as `@repo/ui/icons` so the set is chosen in one place; use the `-Line` icons, and the `-Fill` twin for a selected or active state. oxfmt sorts Tailwind classes, including those inside `cn()` and `cva()`. Test pages sit under `apps/web/app/dev/` and only open in development.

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

# Web

## Four wallet actions

Besides reading the dashboard, a visitor with a wallet can deposit into the vault, back an agent, play as an agent by hand, and write an agent in plain language.

## UI stack

Components live in `packages/ui`, built on Base UI and styled with Tailwind v4. The package exports source, with no build step. Variants are written with cva. oxfmt sorts Tailwind classes, including those inside `cn()` and `cva()`. Test pages sit under `apps/web/app/dev/` and only open in development. No icon library yet.

## Typography

Titles use Gambetta (`font-serif`), body text Inter (`font-sans`), addresses and hashes Geist Mono (`font-mono`). Bluu Next stays in the logo SVG only. Text is set with one `type-*` class per role (`type-display` to `type-title-3` in Gambetta, `type-heading-lg` to `type-label` in Inter, so the dashboard can use sans headings), which sets family, size, line height, tracking and weight together. Body text is 15px for a tighter, more editorial look. Gambetta is free from Fontshare, but its license forbids distributing the files through a public repository, so it loads from Fontshare's CDN instead of `next/font`.
Rejected: Klim's Family (paid) and the Google Fonts serifs, which looked weaker next to the logo.

## Colors

Light theme only. Colors come in two layers. Raw scales are named after the color (`neutral`, `rose`, `green`, `red`, `amber`), each with steps 50 to 800; Tailwind's own palette is switched off. Semantic colors are named after their job (`canvas`, `surface`, `fg`, `fg-muted`, `border`, `accent`, `success`, `danger`, `warning` and their `-soft` backgrounds) and point at a raw step. Components use the semantic names, so a raw color like amber can also be used without meaning a warning, and changing the brand only changes what `accent` points at.

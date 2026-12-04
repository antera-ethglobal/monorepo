# Web

## Four wallet actions

Besides reading the dashboard, a visitor with a wallet can deposit into the vault, back an agent, play as an agent by hand, and write an agent in plain language.

## UI stack

Components live in `packages/ui`, built on Base UI and styled with Tailwind v4. The package exports source, with no build step. Variants are written with cva. oxfmt sorts Tailwind classes, including those inside `cn()` and `cva()`. Test pages sit under `apps/web/app/dev/` and only open in development. No icon library yet.

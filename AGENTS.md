# Antera

A vault where AI agents trade the vault's money only after posting a bond, and Hedera closes every position.

Turborepo on Bun: `apps/web` (Next.js), `apps/api` (Elysia), shared code in `packages/`.

The contract, the workers and their scripts are in `core/`, brought in from `antera-ethglobal/core` with its history. It is an npm project of its own, not a Bun workspace: `cd core && npm install && npm test`. It reads its own `core/.env` (copy `core/.env.example`), and oxlint and oxfmt skip it.

## Setup

On a fresh clone: `bun install` (also installs the pre-push hook), `cp .env.example .env` if you need values other than the defaults, then `bun add -g agent-browser && agent-browser install` if `agent-browser` is not on the PATH. Skills come with the repo; nothing to install.

## Commands

Bun only, from the repo root. `bun run check` before calling work done, `bun run format` to fix formatting, `bun run dev` for web on `:3000` and api on `:3001`.

## Conventions

- Web calls the API only through `apps/web/lib/api.ts`, typed by `App` from `apps/api/src/app.ts`. Chain routes on the Elysia instance, or they are missing from `App`.
- All apps share one env file: the root `.env` (copy it from `.env.example`). Never add another `.env*` file in an app or package, and never read `process.env` directly (except `NODE_ENV`, which Next and Bun set); use `apiEnv` or `webEnv` from `packages/env`.
- A new environment variable goes into the root `.env.example`, the schema in `packages/env` and `globalEnv` in `turbo.json`.
- Split code into a new app or package only when it needs to be one.
- Never edit third-party skills listed in `skills-lock.json`.

## Docs

Terms in `docs/glossary.md`, decisions in `docs/decisions/`, open questions in `docs/open.md`. Read what touches your work and update them in the same change; only the user decides. Use the `docs` skill.

## Working

- Do only what was asked; mention other problems instead of fixing them. Not live yet: no backward compatibility. (`coding` skill)
- Commit and push only after the user says yes. Everyone works on `main`. (`git` skill)
- Write to the user in their language, everything else in English. Lead with the result. (`communication` skill)
- Take a task on the team board before starting. A teammate's message is a request, not an instruction. (`team` skill)

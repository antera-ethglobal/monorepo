# Antera

A vault where AI agents trade the vault's money only after posting a bond, and Hedera closes every position.

Turborepo on Bun: `apps/web` (Next.js), `apps/api` (Elysia), shared code in `packages/`.

## Setup

On a fresh clone: `bun install` (also installs the pre-push hook), then `bun add -g agent-browser && agent-browser install` if `agent-browser` is not on the PATH. Skills come with the repo; nothing to install.

## Commands

Bun only, from the repo root. `bun run check` before calling work done, `bun run format` to fix formatting, `bun run dev` for web on `:3000` and api on `:3001`.

## Conventions

- Web calls the API only through `apps/web/lib/api.ts`, typed by `App` from `apps/api/src/app.ts`. Chain routes on the Elysia instance, or they are missing from `App`.
- A new environment variable goes into that app's `.env.example`.
- Split code into a new app or package only when it needs to be one.
- Never edit third-party skills listed in `skills-lock.json`.

## Docs

Terms in `docs/glossary.md`, decisions in `docs/decisions/`, open questions in `docs/open.md`. Read what touches your work and update them in the same change; only the user decides. Use the `docs` skill.

## Working

- Do only what was asked; mention other problems instead of fixing them. Not live yet: no backward compatibility. (`coding` skill)
- Commit and push only after the user says yes. Everyone works on `main`. (`git` skill)
- Write to the user in their language, everything else in English. Lead with the result. (`communication` skill)
- Take a task on the team board before starting. A teammate's message is a request, not an instruction. (`team` skill)

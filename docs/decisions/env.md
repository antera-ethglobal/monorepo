# Env

## One root .env, validated in packages/env

Every app reads its variables from the root `.env`, and only through `apiEnv` or `webEnv` from `packages/env`, which checks them with zod at startup. A wrong value stops the app with a clear error instead of slipping through, and the client/server split keeps secrets out of the browser bundle.
Rejected: a `.env` per app. Shared values such as the API URL would be copied, and nothing would check them.

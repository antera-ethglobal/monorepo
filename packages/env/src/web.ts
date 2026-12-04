import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const webEnv = createEnv({
  client: {
    NEXT_PUBLIC_API_URL: z.url().default("http://localhost:3001"),
  },
  // Next inlines NEXT_PUBLIC_* into the client bundle only where it is written out in full.
  experimental__runtimeEnv: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },
  emptyStringAsUndefined: true,
});

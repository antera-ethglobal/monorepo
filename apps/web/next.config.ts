import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";

// All apps share the root .env. Next has already loaded its own folder and caches that,
// so the reload flag is needed for the root files to be read.
loadEnvConfig(`${import.meta.dirname}/../..`, undefined, undefined, true);

const nextConfig: NextConfig = {
  transpilePackages: ["@repo/env", "@repo/ui"],
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"] },
    },
  },
};

export default nextConfig;

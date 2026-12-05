import { loadEnvConfig } from "@next/env";
import createMDX from "@next/mdx";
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

// The docs pages are .mdx files in content/docs. Plugins are named by string, as Turbopack needs;
// remark-gfm adds tables.
const withMDX = createMDX({ options: { remarkPlugins: ["remark-gfm"] } });

export default withMDX(nextConfig);

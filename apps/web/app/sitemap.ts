import { webEnv } from "@repo/env/web";
import type { MetadataRoute } from "next";
import { pages } from "@/components/docs/pages";

// The landing, the docs and the app's pages. Add a new public page here.
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    // The docs overview is /docs itself.
    ...pages.map((page) => (page.slug === "overview" ? "/docs" : `/docs/${page.slug}`)),
    "/app",
    "/app/rounds",
    "/app/agents",
    "/app/vault",
    "/app/build",
    "/app/simulation",
  ];
  return paths.map((path) => ({ url: new URL(path, webEnv.NEXT_PUBLIC_SITE_URL).href }));
}

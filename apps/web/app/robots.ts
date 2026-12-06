import { webEnv } from "@repo/env/web";
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: new URL("/sitemap.xml", webEnv.NEXT_PUBLIC_SITE_URL).href,
  };
}

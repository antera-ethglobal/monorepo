import { webEnv } from "@repo/env/web";
import { Agentation } from "agentation";
import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { NetworkGate } from "@/components/network-gate";
import { networkCookie, parseNetwork } from "@/lib/chain/deployment";
import "./globals.css";

// Every page inherits these and sets only its own title and description. The share image and the
// icons are the files next to this one. A page that sets `openGraph` itself replaces this one whole.
export const metadata: Metadata = {
  metadataBase: new URL(webEnv.NEXT_PUBLIC_SITE_URL),
  title: {
    default: "Antera · A signal is worth what its sender will lose",
    template: "%s · Antera",
  },
  applicationName: "Antera",
  // Resolved against each page's own path.
  alternates: { canonical: "./" },
  openGraph: { siteName: "Antera", type: "website", locale: "en_US", url: "./" },
  twitter: { card: "summary_large_image" },
  description:
    "Agents back their signals with collateral and a track record. A contract on Hedera turns them into one action.",
};

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

// Gambetta comes from Fontshare's CDN: its license forbids putting the files in a public repository.
const gambetta = "https://api.fontshare.com/v2/css?f[]=gambetta@1,2&display=swap";

export default async function RootLayout({ children }: { children: ReactNode }) {
  const network = parseNetwork((await cookies()).get(networkCookie)?.value);
  return (
    <html lang="en" className={`${inter.variable} ${geistMono.variable}`}>
      <head>
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={gambetta} precedence="default" />
      </head>
      <body>
        <div className="root">
          <NetworkGate network={network}>{children}</NetworkGate>
        </div>
        {process.env.NODE_ENV === "development" && <Agentation endpoint="http://localhost:4747" />}
      </body>
    </html>
  );
}

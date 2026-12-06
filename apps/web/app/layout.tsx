import { Agentation } from "agentation";
import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { NetworkGate } from "@/components/network-gate";
import { networkCookie, parseNetwork } from "@/lib/chain/deployment";
import "./globals.css";

export const metadata: Metadata = {
  title: "Antera",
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

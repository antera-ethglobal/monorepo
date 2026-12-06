import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { agentCardCookie, sidebarCookie } from "@/components/app-cookies";
import { AppShell } from "@/components/app-shell";
import { LiveProvider } from "@/components/live/live";
import { WalletProvider } from "@/components/live/wallet";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const jar = await cookies();
  return (
    <WalletProvider>
      <LiveProvider>
        <AppShell
          defaultFolded={jar.get(sidebarCookie)?.value === "folded"}
          defaultCardHidden={jar.get(agentCardCookie)?.value === "hidden"}
        >
          {children}
        </AppShell>
      </LiveProvider>
    </WalletProvider>
  );
}

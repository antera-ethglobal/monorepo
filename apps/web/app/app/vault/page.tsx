import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { phases } from "@/components/rounds/mock";
import { VaultView } from "@/components/vault/vault-view";

export const metadata: Metadata = { title: "Vault · Antera" };

type Props = { searchParams: Promise<{ phase?: string }> };

// What the vault holds against this round's target, the visitor's share with Deposit and
// Withdraw, and the vault over time, on mock data for now. `phase` in the URL is read only by the
// development bar, as on Rounds.
export default async function VaultPage({ searchParams }: Props) {
  const params = await searchParams;
  const phase = phases.find((p) => p.toLowerCase() === params.phase) ?? "Wait";
  return (
    <>
      <PageHeader title="Vault" />
      <VaultView initialPhase={phase} />
    </>
  );
}

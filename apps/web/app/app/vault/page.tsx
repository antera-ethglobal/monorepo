import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { VaultView } from "@/components/vault/vault-view";

export const metadata: Metadata = { title: "Vault · Antera" };

// What the vault holds against this round's target, the visitor's share with Deposit and
// Withdraw, and the vault over time, read from the contract in the visitor's browser.
export default function VaultPage() {
  return (
    <>
      <PageHeader title="Vault" />
      <VaultView />
    </>
  );
}

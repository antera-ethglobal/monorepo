import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { LiveRounds } from "@/components/rounds/live-rounds";

export const metadata: Metadata = {
  title: "Rounds",
  description: "The open round and every past round, read live from the contract.",
};

// All rounds in one line, the open round, and past rounds, read from the contract in the browser.
export default function RoundsPage() {
  return (
    <>
      <PageHeader title="Rounds" />
      <LiveRounds />
    </>
  );
}

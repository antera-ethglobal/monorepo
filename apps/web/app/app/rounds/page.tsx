import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { LiveRounds } from "@/components/rounds/live-rounds";
import { phases } from "@/components/rounds/mock";

export const metadata: Metadata = { title: "Rounds · Antera" };

type Props = { searchParams: Promise<{ phase?: string }> };

// All rounds in one line, the live round, and past rounds, on mock data for now. `phase` in the
// URL is read only by the development bar.
export default async function RoundsPage({ searchParams }: Props) {
  const params = await searchParams;
  const phase = phases.find((p) => p.toLowerCase() === params.phase) ?? "Wait";
  return (
    <>
      <PageHeader title="Rounds" />
      <LiveRounds initialPhase={phase} />
    </>
  );
}

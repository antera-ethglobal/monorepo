import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { PortfolioView } from "@/components/portfolio/portfolio-view";
import { phases } from "@/components/rounds/mock";

export const metadata: Metadata = { title: "Portfolio · Antera" };

type Props = { searchParams: Promise<{ phase?: string; empty?: string }> };

// The visitor's own money: its value over time by source, the vault share, backings and forecasts,
// on mock data for now. `phase` in the URL is read only by the development bar, as on Rounds, and
// `empty=1` shows a visitor with nothing yet until accounts exist.
export default async function PortfolioPage({ searchParams }: Props) {
  const params = await searchParams;
  const phase = phases.find((p) => p.toLowerCase() === params.phase) ?? "Wait";
  return (
    <>
      <PageHeader title="Portfolio" />
      <PortfolioView initialPhase={phase} initialEmpty={params.empty === "1"} />
    </>
  );
}

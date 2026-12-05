import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { round } from "@/components/rounds/mock";
import { pastRound } from "@/components/rounds/past";
import { PastRound } from "@/components/rounds/past-round";

type Props = { params: Promise<{ n: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { n } = await params;
  return { title: `Round #${n} · Antera` };
}

// A settled round, the same view as the live round with its payouts and HCS records. The live
// round's own number goes to /app/rounds; a round the mock doesn't have is not found.
export default async function RoundPage({ params }: Props) {
  const { n } = await params;
  const number = /^[1-9]\d*$/.test(n) ? Number(n) : Number.NaN;
  if (number === round.n) redirect("/app/rounds");
  if (!pastRound(number)) notFound();
  return (
    <>
      <PageHeader title={`Round #${n}`} parent={{ label: "Rounds", href: "/app/rounds" }} />
      <PastRound n={number} />
    </>
  );
}

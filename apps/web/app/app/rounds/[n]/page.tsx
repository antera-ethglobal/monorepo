import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { PastRound } from "@/components/rounds/past-round";

type Props = { params: Promise<{ n: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { n } = await params;
  return {
    title: `Round #${n}`,
    description: `Round #${n} as it settled, with its payouts and records.`,
  };
}

// A settled round, the same view as the open round with its payouts and records. Which rounds
// exist is only known in the browser, where the contract is read.
export default async function RoundPage({ params }: Props) {
  const { n } = await params;
  if (!/^[1-9]\d*$/.test(n)) notFound();
  return (
    <>
      <PageHeader title={`Round #${n}`} parent={{ label: "Rounds", href: "/app/rounds" }} />
      <PastRound n={Number(n)} />
    </>
  );
}

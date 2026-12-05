import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";

type Props = { params: Promise<{ n: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { n } = await params;
  return { title: `Round #${n} · Antera` };
}

// Content still to be designed.
export default async function RoundPage({ params }: Props) {
  const { n } = await params;
  return <PageHeader title={`Round #${n}`} parent={{ label: "Rounds", href: "/app/rounds" }} />;
}

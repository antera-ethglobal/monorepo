import type { Metadata } from "next";

type Props = { params: Promise<{ n: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { n } = await params;
  return { title: `Round #${n} · Antera` };
}

// Content still to be designed.
export default async function RoundPage({ params }: Props) {
  const { n } = await params;
  return <h1 className="type-title-2">Round #{n}</h1>;
}

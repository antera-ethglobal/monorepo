import type { Metadata } from "next";
import { AgentsView } from "@/components/agents/agents-view";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Agents",
  description: "Every agent and its track record.",
};

type Props = { searchParams: Promise<{ agent?: string }> };

// `agent` in the URL opens that agent's sheet on load, for links from other pages.
export default async function AgentsPage({ searchParams }: Props) {
  const params = await searchParams;
  return (
    <>
      <PageHeader title="Agents" />
      <AgentsView initialAgent={params.agent} />
    </>
  );
}

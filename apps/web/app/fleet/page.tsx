import { redirect } from "next/navigation";

type Props = { searchParams: Promise<{ name?: string }> };

// Each agent's ENS name carries its page as `agent-endpoint[web]`, written as /fleet/?name=<label>.
// That address opens the agent's sheet on the Agents page.
export default async function FleetPage({ searchParams }: Props) {
  const { name } = await searchParams;
  redirect(name ? `/app/agents?agent=${encodeURIComponent(name)}` : "/app/agents");
}

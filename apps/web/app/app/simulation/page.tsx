import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { ReplayView } from "@/components/simulation/replay-view";

export const metadata: Metadata = { title: "Simulation · Antera" };

export default function SimulationPage() {
  return (
    <>
      <PageHeader title="Simulation" />
      <ReplayView />
    </>
  );
}

import type { Metadata } from "next";
import { OverviewView } from "@/components/overview/overview-view";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Overview",
  description: "The open round, the vault and the agents' scores, read live from the contract.",
};

export default function OverviewPage() {
  return (
    <>
      <PageHeader title="Overview" />
      <OverviewView />
    </>
  );
}

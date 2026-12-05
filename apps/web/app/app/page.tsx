import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Overview · Antera" };

// Content still to be designed.
export default function OverviewPage() {
  return <PageHeader title="Overview" />;
}

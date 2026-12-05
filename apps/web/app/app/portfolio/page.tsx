import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Portfolio · Antera" };

// Content still to be designed.
export default function PortfolioPage() {
  return <PageHeader title="Portfolio" />;
}

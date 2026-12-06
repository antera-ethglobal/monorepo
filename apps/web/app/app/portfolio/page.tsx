import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { PortfolioView } from "@/components/portfolio/portfolio-view";

export const metadata: Metadata = {
  title: "Portfolio",
  description:
    "Your own money in Antera: its value over time, your vault share and your forecasts.",
};

// The connected wallet's own money: its value over time by source, the vault share and forecasts,
// read from the contract in the browser.
export default function PortfolioPage() {
  return (
    <>
      <PageHeader title="Portfolio" />
      <PortfolioView />
    </>
  );
}

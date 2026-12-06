import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DocsShell } from "../../components/docs/docs-shell";
import { searchIndex } from "../../components/docs/source";

export const metadata: Metadata = {
  // `absolute` keeps the root layout's "· Antera" off the overview's title.
  title: { absolute: "Antera Docs", template: "%s · Antera Docs" },
  description: "How Antera's rounds, bonds and vault work.",
};

export default async function DocsLayout({ children }: { children: ReactNode }) {
  return <DocsShell index={await searchIndex()}>{children}</DocsShell>;
}

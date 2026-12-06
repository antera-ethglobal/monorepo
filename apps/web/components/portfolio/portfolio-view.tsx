"use client";

import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { RiHistoryLine } from "@repo/ui/icons";
import { TextMorph } from "@repo/ui/text-morph";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { Loading, useLive } from "@/components/live/live";
import { useWallet, walletError } from "@/components/live/wallet";
import { signed, signedPct } from "@/components/rounds/lib";
import { dollars, fmt, tone } from "@/components/vault/format";
import { ActivitySheet } from "./activity";
import { Legend, RangeButtons, ValueChart } from "./chart";
import { gainOver, pointsFor, type Range, sinceOf, usePortfolio } from "./live";
import { RevealLine } from "./reveal";
import { Rows } from "./rows";

const link =
  "text-fg-muted underline decoration-border-strong underline-offset-2 transition-colors hover:text-fg hover:decoration-fg-muted";

// The Portfolio page: one drawing leads. The connected wallet's value over time, stacked by source
// (vault share, backings, forecast bonds), under a lead figure in the Vault page's style; compact
// rows per source below link to where each is changed, a quiet line reveals a sealed forecast in
// place, and the full history sits behind "All activity". Without a wallet, or with one that has
// put nothing in, the chart's place says what will show there.
export function PortfolioView() {
  const { error } = useLive();
  const live = usePortfolio();
  const [range, setRange] = useState<Range>("all");
  const [sheet, setSheet] = useState(false);

  if (!live) return <Loading error={error} />;
  const { rounds, mine, portfolio } = live;
  const points = portfolio ? pointsFor(range, portfolio.points) : [];
  const gain = portfolio && gainOver(points);
  const since = portfolio ? sinceOf(range, portfolio.since) : "";

  return (
    <div className="flex flex-col px-6 pt-1 pb-28">
      <section aria-labelledby="portfolio-total" className="flex min-w-0 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 id="portfolio-total" className="type-heading-sm">
            Your money in Antera
          </h2>
          {portfolio && (
            <Button
              size="sm"
              variant="secondary"
              startIcon={<RiHistoryLine />}
              onClick={() => setSheet(true)}
            >
              All activity
            </Button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 tabular-nums">
          <div className="flex flex-col gap-1">
            <span className="flex items-baseline gap-1.5 type-heading-lg leading-none">
              <TextMorph>{fmt(portfolio?.total ?? 0, 2)}</TextMorph>
              <span className="type-body-sm text-fg-muted">HBAR</span>
            </span>
            <span className="type-caption text-fg-muted">
              {portfolio
                ? `${dollars(portfolio.total * portfolio.price)} at $${portfolio.price.toFixed(5)}`
                : mine
                  ? "Nothing in Antera yet"
                  : "No wallet connected"}
            </span>
          </div>
          {gain && (
            <div className="flex flex-col items-end gap-1">
              <span
                className={cn(
                  "flex items-baseline gap-1.5 type-heading-lg leading-none",
                  tone(gain.total),
                )}
              >
                <TextMorph>{signed(gain.total, 2)}</TextMorph>
                <span className="type-body-sm text-fg-muted">HBAR</span>
              </span>
              <span className="type-caption text-fg-muted">
                <span className={tone(gain.total)}>{signedPct(gain.pct)}</span> {since}
              </span>
            </div>
          )}
        </div>

        {portfolio ? (
          <>
            <div className="mt-6 mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <Legend />
              <RangeButtons range={range} onChange={setRange} />
            </div>
            {points.length < 2 ? <EmptyChart /> : <ValueChart points={points} range={range} />}
          </>
        ) : (
          <EmptyChart>{!mine && <Connect />}</EmptyChart>
        )}
      </section>

      <div className="mt-6">
        {mine?.sealed && rounds.phase === "Reveal" && (
          <RevealLine snapshot={rounds.snapshot} mine={mine} />
        )}
        <Rows portfolio={portfolio} gains={gain && gain.by} since={since} phase={rounds.phase} />
      </div>

      <p className="mt-6 type-caption text-fg-muted">
        How the money moves is in the docs:{" "}
        <Link href="/docs/bonds-and-payouts" className={link}>
          Bonds and payouts
        </Link>{" "}
        and{" "}
        <Link href="/docs/profit-and-first-loss" className={link}>
          Profit and first loss
        </Link>
        .
      </p>

      {mine && portfolio && (
        <ActivitySheet
          open={sheet}
          onOpenChange={setSheet}
          account={mine.account}
          items={portfolio.activity}
        />
      )}
    </div>
  );
}

function EmptyChart({ children }: { children?: ReactNode }) {
  return (
    <div className="mt-6 flex h-44 flex-col items-center justify-center gap-1 px-6 text-center sm:h-52">
      <p className="type-body-sm text-fg">Nothing here yet</p>
      <p className="max-w-sm type-caption text-pretty text-fg-muted">
        Your value shows here, split by source, once you deposit into the vault, back an agent or
        forecast a round.
      </p>
      {children}
    </div>
  );
}

function Connect() {
  const { available, connect } = useWallet();
  const [error, setError] = useState("");
  if (!available) {
    return (
      <p className="type-caption text-fg-muted">A browser wallet such as MetaMask is needed.</p>
    );
  }
  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        className="mt-2"
        onClick={() => {
          setError("");
          connect().catch((e: unknown) => setError(walletError(e)));
        }}
      >
        Connect wallet
      </Button>
      {error && <p className="type-caption text-danger">{error}</p>}
    </>
  );
}

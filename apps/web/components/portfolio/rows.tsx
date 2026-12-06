"use client";

import { cn } from "@repo/ui/cn";
import { RiArrowRightLine } from "@repo/ui/icons";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { useLive } from "@/components/live/live";
import { useWallet, walletError } from "@/components/live/wallet";
import { signed } from "@/components/rounds/lib";
import { whenOf } from "@/components/rounds/live";
import type { Phase } from "@/components/rounds/round";
import { fmt, n, pct, tone } from "@/components/vault/format";
import { HEDERA } from "@/lib/chain/deployment";
import { encodeCall } from "@/lib/chain/live";
import { Swatch, sources } from "./chart";
import type { Forecast, Portfolio } from "./live";

const place =
  "order-last col-span-2 justify-self-start md:order-none md:col-span-1 md:justify-self-end";
const quiet =
  "inline-flex items-center gap-1 type-caption text-fg-muted underline decoration-border-strong underline-offset-2 transition-colors hover:text-fg hover:decoration-fg-muted";

/** Where the visitor's latest forecast stands; `phase` is the open round's. */
function forecastLine(f: Forecast, phase: Phase) {
  const round = `Round ${n(f.n)}`;
  const bond = `${fmt(f.bond, 2)} HBAR`;
  if (f.end?.how === "scored") {
    return `${round}: ${pct(f.end.p)} paid back ${fmt(f.bond + f.end.change, 2)} HBAR`;
  }
  if (f.end?.how === "not revealed") {
    return `${round}: not revealed, the ${bond} bond went to the vault`;
  }
  if (f.end) return `${round}: called off, the ${bond} bond came back`;
  if (f.p !== null) return `${round}: revealed ${pct(f.p)}, ${bond} bond`;
  if (phase === "Seal") return `${round}: ${bond} sealed, reveal opens at ${whenOf(f.revealOpens)}`;
  if (phase === "Reveal") return `${round}: ${bond} sealed, reveal by ${whenOf(f.revealCloses)}`;
  return `${round}: not revealed, the ${bond} bond goes to the vault`;
}

// One compact row per source under the chart, doubling as its legend: the swatch and name, one
// quiet line, the value now with its gain or loss over the chosen range, and a link to where it is
// changed. Only collecting what forecasts paid back is done here.
export function Rows({
  portfolio,
  gains,
  since,
  phase,
}: {
  portfolio: Portfolio | null;
  gains: { vault: number; backings: number; forecasts: number } | null;
  since: string;
  phase: Phase;
}) {
  const p = portfolio;
  return (
    <section aria-label="By source" className="flex flex-col border-t border-border">
      <Row
        source={0}
        detail={
          p?.vault.shares ? (
            <>
              {fmt(p.vault.shares, 2)} shares · {pct(p.vault.ofVault, 2)} of the vault
            </>
          ) : (
            "No share yet"
          )
        }
        value={p?.vault.value}
        gain={gains?.vault}
        since={since}
        href="/app/vault"
        action="Deposit or withdraw"
      />
      <Row
        source={1}
        detail="Backing is not in the contract yet"
        value={p ? 0 : undefined}
        gain={gains?.backings}
        since={since}
        href="/app/agents"
        action="Back an agent"
      />
      <Row
        source={2}
        detail={p?.forecasts.last ? forecastLine(p.forecasts.last, phase) : "No forecasts yet"}
        value={p?.forecasts.value}
        gain={gains?.forecasts}
        since={since}
        href="/app/rounds"
        action="Forecast a round"
      >
        {p && p.forecasts.pending > 0 && <Collect pending={p.forecasts.pending} />}
      </Row>
    </section>
  );
}

function Row({
  source,
  detail,
  value,
  gain,
  since,
  href,
  action,
  children,
}: {
  source: number;
  detail: ReactNode;
  value: number | undefined;
  gain: number | undefined;
  since: string;
  href: string;
  action: string;
  /** Takes the link's place. */
  children?: ReactNode;
}) {
  const s = sources[source]!;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1.5 border-b border-border py-3.5 md:grid-cols-[9.5rem_minmax(0,1fr)_9rem_10.5rem]">
      <span className="flex items-center gap-2 type-body-sm text-fg-muted">
        <Swatch className={s.swatch} />
        {s.label}
      </span>
      <div className="order-last col-span-2 min-w-0 type-caption text-fg-muted tabular-nums md:order-none md:col-span-1">
        {detail}
      </div>
      <div className="flex flex-col items-end text-right tabular-nums">
        <span className={cn("type-body font-medium", value === undefined && "text-fg-muted")}>
          {value === undefined ? "–" : `${fmt(value, 2)} HBAR`}
        </span>
        {gain !== undefined && (
          <span className="type-caption text-fg-muted">
            <span className={Math.abs(gain) < 0.005 ? undefined : tone(gain)}>
              {Math.abs(gain) < 0.005 ? "0.00" : signed(gain, 2)}
            </span>{" "}
            {since}
          </span>
        )}
      </div>
      {children || (
        <Link href={href} className={cn(place, quiet)}>
          {action}
          <RiArrowRightLine className="size-3.5" />
        </Link>
      )}
    </div>
  );
}

function Collect({ pending }: { pending: number }) {
  const { send } = useWallet();
  const { refresh } = useLive();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function collect() {
    setBusy(true);
    setError("");
    try {
      await send({ to: HEDERA.rounds, data: encodeCall.claim() });
      await refresh();
    } catch (e) {
      setError(walletError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={cn(place, "flex flex-col items-start gap-0.5 md:items-end")}>
      <button
        type="button"
        disabled={busy}
        onClick={collect}
        className={cn(quiet, "cursor-pointer disabled:cursor-wait disabled:opacity-50")}
      >
        {busy ? "Collecting" : `Collect ${fmt(pending, 2)} HBAR`}
        <RiArrowRightLine className="size-3.5" />
      </button>
      {error && <span className="type-caption text-pretty text-danger md:text-right">{error}</span>}
    </div>
  );
}

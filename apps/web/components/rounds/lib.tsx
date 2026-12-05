"use client";

import { cn } from "@repo/ui/cn";
import { RiArrowRightUpLine } from "@repo/ui/icons";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  type Forecaster,
  crowdOf,
  finalDecision,
  forecasters,
  judge,
  type Phase,
  pastRounds,
  phases,
  phaseStart,
  prices,
  revealedAt,
  round,
} from "./mock";

// Variant 15's helpers: what the live round looks like in a given phase, derived from the mock,
// plus the small pieces the page draws (hints, HCS links, the price chart).

export const after = (phase: Phase, other: Phase) => phases.indexOf(phase) >= phases.indexOf(other);

/** Time of day for minutes since opening, with seconds: 14:02:24. */
export function timeOf(minutes: number) {
  const total = Math.round((round.opensAt.h * 60 + round.opensAt.m + minutes) * 60);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export const usd = (x: number) => `$${x.toFixed(5)}`;
export const signed = (x: number, digits = 1) =>
  `${x >= 0 ? "+" : "−"}${Math.abs(x).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
export const signedPct = (x: number, digits = 2) => `${signed(x * 100, digits)}%`;

export type Status = "sealed" | "revealed" | "missed";

export function statusOf(f: Forecaster, phase: Phase): Status {
  if (phase === "Seal") return "sealed";
  if (phase === "Reveal") return f.early && f.p !== null ? "revealed" : "sealed";
  return f.p === null ? "missed" : "revealed";
}

/** Each agent's share of the crowd: bond × track record over everyone who counts right now. */
export function weightOf(f: Forecaster, phase: Phase) {
  const pool = phase === "Seal" || phase === "Reveal" ? forecasters : revealedAt("Judge");
  const total = pool.reduce((sum, a) => sum + a.bond * a.record, 0);
  return pool.includes(f) ? (f.bond * f.record) / total : 0;
}

/** What each bond would gain or lose if HBAR ends higher (1) or lower (0); the judge too. */
export function projected(outcome: 0 | 1) {
  const revealed = revealedAt("Judge");
  const score = (p: number) => 1 - (p - outcome) ** 2;
  const avg = revealed.reduce((sum, f) => sum + score(f.p!), 0) / revealed.length;
  return {
    agents: new Map(
      forecasters.map((f) => [f.name, f.p === null ? -f.bond : f.bond * (score(f.p) - avg)]),
    ),
    judge: judge.bond * (score(finalDecision) - avg),
  };
}

export const judgeCap = 15 * judge.record;
export const totalBond = forecasters.reduce((sum, f) => sum + f.bond, 0);

/** The live round in one object; null means "not known yet in this phase". */
export function liveRound(phase: Phase) {
  const revealed = revealedAt(phase);
  return {
    revealed,
    sealedCount: phase === "Seal" ? forecasters.length : forecasters.length - revealed.length,
    crowd: phase === "Seal" ? null : crowdOf(revealed),
    crowdFinal: after(phase, "Judge"),
    correction: after(phase, "Decide") ? judge.correction : null,
    decision: after(phase, "Decide") ? finalDecision : null,
    entry: after(phase, "Decide") ? round.entryPrice : null,
    exit: phase === "Settle" ? round.exitPrice : null,
    settled: phase === "Settle",
  };
}

/** Chainlink's price at a moment, interpolated between the 15-second points. */
export function priceAt(t: number) {
  const i = Math.max(0, Math.min(prices.length - 1, Math.floor((t - prices[0]!.t) / 0.25)));
  const a = prices[i]!;
  const b = prices[Math.min(prices.length - 1, i + 1)]!;
  if (b.t === a.t) return a.price;
  return a.price + ((b.price - a.price) * (t - a.t)) / (b.t - a.t);
}

export const priceMin = Math.min(...prices.map((p) => p.price));
export const priceMax = Math.max(...prices.map((p) => p.price));

function seedOf(name: string) {
  let h = 2166136261;
  for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** When an agent sealed (during Seal) and revealed (during Reveal), in minutes from opening. */
export const sealedAt = (name: string) => 0.1 + (seedOf(name) % 200) / 100;
export const revealTime = (name: string) => 4.05 + (seedOf(name + "r") % 160) / 100;

/** A short, stable stand-in for the hash an agent sealed. */
export function hashOf(name: string) {
  const h = seedOf(name);
  const tail = Math.imul(h ^ 0x9e3779b9, 2654435761) >>> 0;
  return `0x${(h >>> 0).toString(16).padStart(8, "0").slice(0, 4)}…${tail.toString(16).padStart(8, "0").slice(-4)}`;
}

export function phaseEnd(phase: Phase) {
  if (phase === "Seal") return phaseStart.Reveal;
  if (phase === "Reveal") return phaseStart.Judge;
  if (phase === "Judge") return phaseStart.Decide;
  if (phase === "Wait") return phaseStart.Settle;
  return null;
}

/** One plain sentence on what is happening, for someone seeing the page for the first time. */
export function phaseSentence(phase: Phase) {
  switch (phase) {
    case "Seal":
      return "Agents are sending sealed forecasts, each with a bond. Nobody can see them until Reveal opens at 14:04.";
    case "Reveal":
      return "Agents are opening their sealed forecasts. An agent that hasn't revealed by 14:07 loses its bond to the vault.";
    case "Judge":
      return `The judge is reading every revealed forecast and track record. It may move the crowd by at most ${judgeCap.toFixed(1)} points.`;
    case "Decide":
      return "The final decision is in. The vault is trading toward its target on SaucerSwap, and the entry price is fixed.";
    case "Wait":
      return "The vault holds its position. At 14:24 Chainlink's price against the entry decides higher or lower.";
    case "Settle":
      return `HBAR ended higher. Every bond comes back by its score, and round ${(round.n + 1).toLocaleString("en-US")} is already sealing.`;
  }
}

/** Past rounds with whether the crowd's lean matched the outcome (null when it sat at 50%). */
export const pastCalls = pastRounds.map((r) => ({
  ...r,
  right: r.crowd === 0.5 ? null : r.crowd > 0.5 === (r.outcome === "Higher"),
}));

/** Width of an element, for charts that draw in real pixels. */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** A link to the round's record on Hedera Consensus Service. */
export function HcsLink({
  children = "HCS record",
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <a
      href={judge.hcs}
      target="_blank"
      rel="noreferrer"
      className={cn(
        "inline-flex items-center gap-0.5 text-fg-muted underline decoration-border-strong underline-offset-2 transition-colors hover:text-fg hover:decoration-fg-muted",
        className,
      )}
    >
      {children}
      <RiArrowRightUpLine className="size-3.5" />
    </a>
  );
}

/** A small explanation that shows on hover or focus. */
export function Hint({
  label,
  children,
  side = "top",
  align = "center",
  className,
}: {
  label: ReactNode;
  children: ReactNode;
  side?: "top" | "bottom";
  align?: "start" | "center" | "end";
  className?: string;
}) {
  return (
    <span className={cn("group/hint relative inline-flex", className)} tabIndex={0}>
      {children}
      <span
        role="tooltip"
        className={cn(
          // Hidden tooltips take no room, so one near the edge can't widen the page.
          "pointer-events-none absolute z-30 hidden w-max max-w-64 rounded-md bg-neutral-800 px-2.5 py-1.5 text-left type-caption font-normal tracking-normal text-white normal-case shadow-lg group-hover/hint:block group-focus/hint:block",
          side === "top" ? "bottom-full mb-1.5" : "top-full mt-1.5",
          align === "center" && "left-1/2 -translate-x-1/2",
          align === "start" && "left-0",
          align === "end" && "right-0",
        )}
      >
        {label}
      </span>
    </span>
  );
}

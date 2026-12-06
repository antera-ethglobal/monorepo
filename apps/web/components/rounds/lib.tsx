"use client";

import { cn } from "@repo/ui/cn";
import { RiArrowRightUpLine } from "@repo/ui/icons";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { topicLink } from "@/lib/chain/deployment";
import { type Forecaster, type Phase, phaseStart } from "./round";

// The small pieces the app's pages share: number formats, hints, links to records, and the width
// hook the charts draw with.

export { after } from "./round";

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
  if (f.p !== null) return "revealed";
  return phase === "Reveal" ? "sealed" : "missed";
}

export function phaseEnd(phase: Phase) {
  if (phase === "Seal") return phaseStart.Reveal;
  if (phase === "Reveal") return phaseStart.Judge;
  if (phase === "Judge") return phaseStart.Decide;
  if (phase === "Wait") return phaseStart.Settle;
  return null;
}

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

/** A link to a record on Hedera Consensus Service; the rounds' topic unless `href` names one. */
export function HcsLink({
  children = "HCS record",
  href = topicLink,
  className,
}: {
  children?: ReactNode;
  href?: string;
  className?: string;
}) {
  return (
    <a
      href={href}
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

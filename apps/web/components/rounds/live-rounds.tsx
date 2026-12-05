"use client";

import { cn } from "@repo/ui/cn";
import { useEffect, useState } from "react";
import { phaseEnd } from "./lib";
import { nowIn, type Phase, phases } from "./mock";
import { RoundsView } from "./rounds-view";

// The current time, updated every second, so the mock round's clock runs.
function useTick() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

// Runs the mock round's clock inside the current phase and, in development, a bar to step
// through the phases (kept in the URL as ?phase=).
export function LiveRounds({ initialPhase }: { initialPhase: Phase }) {
  const [phase, setPhase] = useState(initialPhase);
  const [enteredAt, setEnteredAt] = useState(() => Date.now());
  const tick = useTick();

  const end = phaseEnd(phase);
  const elapsed = Math.max(0, (tick - enteredAt) / 1000);
  // The clock never runs past the phase's end, so the mock holds still at 0:00.
  const now = end === null ? nowIn[phase] : Math.min(end, nowIn[phase] + elapsed / 60);
  const s = Math.max(0, Math.round(((end ?? now) - now) * 60));
  const left = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <>
      <RoundsView phase={phase} now={now} left={left} />
      {process.env.NODE_ENV === "development" && (
        <div className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-0.5 rounded-lg bg-neutral-800 p-1 font-mono text-xs text-white shadow-lg">
          {phases.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setPhase(p);
                setEnteredAt(Date.now());
                const url = new URL(window.location.href);
                url.searchParams.set("phase", p.toLowerCase());
                window.history.replaceState(null, "", url);
              }}
              className={cn(
                "rounded px-2 py-1",
                p === phase ? "bg-white text-neutral-800" : "hover:bg-white/10",
              )}
            >
              {p}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

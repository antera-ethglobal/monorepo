"use client";

import { Loading, useLive } from "@/components/live/live";
import { useRounds } from "./live";
import { RoundsView } from "./rounds-view";

// The Rounds page body on the contract's open round, redrawn as the clock and the chain move.
export function LiveRounds() {
  const { error } = useLive();
  const rounds = useRounds();
  if (!rounds) return <Loading error={error} />;
  return <RoundsView rounds={rounds} />;
}

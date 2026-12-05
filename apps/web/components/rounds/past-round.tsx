"use client";

import { roundLength } from "./mock";
import { pastRound } from "./past";
import { RoundsView } from "./rounds-view";

// A settled round at /app/rounds/[n]: the live round's view in its Settle state, with its payouts
// and its records on HCS. Built on the client from the round number, since the mock is code.
export function PastRound({ n }: { n: number }) {
  const past = pastRound(n);
  if (!past) return null;
  return <RoundsView phase="Settle" now={roundLength} left="0:00" past={past} />;
}

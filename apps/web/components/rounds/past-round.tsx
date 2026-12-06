"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loading, useLive } from "@/components/live/live";
import { usePrints, useRounds } from "./live";
import { RoundsView } from "./rounds-view";

// A settled round at /app/rounds/[n]: the live round's view in its Settle state, with its payouts
// and its records. The open round's own number goes back to /app/rounds.
export function PastRound({ n }: { n: number }) {
  const { error } = useLive();
  const rounds = useRounds();
  const router = useRouter();
  const record = rounds?.snapshot.history.rounds.get(n);
  const prints = usePrints(record?.openedAt ?? null);
  const live = rounds?.current.n === n;
  useEffect(() => {
    if (live) router.replace("/app/rounds");
  }, [live, router]);

  if (!rounds) return <Loading error={error} />;
  const past = rounds.past(n, prints);
  if (!past) {
    return (
      <p className="px-6 pt-1 type-body-sm text-fg-muted">
        {record?.voided
          ? `Round ${n} was called off before the vault traded, and every revealed bond went back.`
          : `There is no settled round ${n}.`}{" "}
        <Link href="/app/rounds" className="text-fg underline underline-offset-2">
          Back to Rounds
        </Link>
      </p>
    );
  }
  return <RoundsView rounds={rounds} past={past} />;
}

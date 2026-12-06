"use client";

import { useMemo } from "react";
import { useWallet } from "@/components/live/wallet";
import { sorted, useRounds, whenOf } from "@/components/rounds/live";
import { fmt, n, pct } from "@/components/vault/format";
import { nowSec } from "@/lib/chain/clock";
import type { RoundRecord, Transfer } from "@/lib/chain/history";
import { contractPhase, type Mine, type Snapshot } from "@/lib/chain/live";

// The connected wallet's own money in the contract, in the shapes the Portfolio views draw: what it
// holds now, a point per settled round since it first put HBAR in, and everything it did. All of it
// comes from the contract's logs and the wallet's balances there. Backing is not in the contract
// yet (docs/open.md), so that source is always zero.

export type Sources = { vault: number; backings: number; bonds: number };

/** How a round ended for a bond. */
type End =
  | { how: "scored"; at: number; change: number; p: number; score: number; up: boolean }
  | { how: "not revealed" | "called off"; at: number; change: number };

/** A forecast by hand: the visitor's seal in one round and what became of its bond. */
export type Forecast = {
  n: number;
  bond: number;
  /** Probability of higher; null until revealed. */
  p: number | null;
  sealedAt: number;
  revealOpens: number;
  revealCloses: number;
  /** Null while the bond is still out. */
  end: End | null;
};

export type Portfolio = {
  /** Chainlink HBAR/USD. */
  price: number;
  total: number;
  vault: { value: number; shares: number; ofVault: number };
  forecasts: {
    /** The bond out in the open round plus what ended rounds paid back and is not collected yet. */
    value: number;
    /** HBAR waiting to be collected. */
    pending: number;
    last: Forecast | null;
  };
  /** When the visitor first deposited or sealed, in network seconds. */
  since: number;
  points: Point[];
  activity: Activity[];
};

export type Point = {
  key: string;
  label: string;
  /** A second line under the label in the reading. */
  note?: string;
  /** Network seconds. */
  at: number;
  values: Sources;
  /** Gain or loss since the point before, by source; money moved in or out doesn't count. */
  result: { vault: number; backings: number; forecasts: number };
  /** HBAR the visitor put in since the point before. */
  flow: number;
  now?: boolean;
};

export const totalOf = (p: Point) => p.values.vault + p.values.backings + p.values.bonds;
export const resultOf = (p: Point) => p.result.vault + p.result.backings + p.result.forecasts;

export type Kind = "vault" | "backings" | "forecasts";
export type Activity = {
  key: string;
  kind: Kind;
  at: number;
  /** "Today" or the day, for grouping. */
  day: string;
  time: string;
  title: string;
  detail: string;
  /** Money moved in or out (neutral) or a gain or loss (green or red). */
  amount: number;
  money: "moved" | "result";
  href?: string;
};

const dayFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const dayOf = (sec: number) => dayFormat.format(new Date(sec * 1000));

function forecastIn(r: RoundRecord, account: string): Forecast | null {
  const seal = r.seals.find((s) => s.agent === account);
  if (!seal) return null;
  const reveal = r.reveals.find((x) => x.agent === account);
  const score = r.scores.find((s) => s.agent === account);
  let end: End | null = null;
  if (score && r.settled) {
    end = {
      how: "scored",
      at: r.settled.at,
      change: score.payout - seal.bond,
      p: score.p,
      score: score.score,
      up: r.settled.up,
    };
  } else if (r.forfeits.includes(account)) {
    end = { how: "not revealed", at: r.revealEnd, change: -seal.bond };
  } else if (r.voided) {
    // The logs don't say when a round was called off.
    end = { how: "called off", at: (reveal ?? seal).at, change: 0 };
  }
  return {
    n: r.n,
    bond: seal.bond,
    p: reveal?.p ?? null,
    sealedAt: seal.at,
    revealOpens: r.commitEnd,
    revealCloses: r.revealEnd,
    end,
  };
}

/** One thing that changed what the visitor has in the contract. */
type Move = {
  at: number;
  source: "vault" | "forecasts";
  /** HBAR the visitor put in, or took out when negative. */
  hbar: number;
  shares: number;
  /** Change in the HBAR the contract holds for the visitor's forecasts. */
  bonds: number;
};

function movesOf(transfers: Transfer[], forecasts: Forecast[]): Move[] {
  const moves: Move[] = transfers.map((t) =>
    t.kind === "deposit"
      ? { at: t.at, source: "vault", hbar: t.hbar, shares: t.shares, bonds: 0 }
      : t.kind === "withdraw"
        ? { at: t.at, source: "vault", hbar: -t.hbar, shares: -t.shares, bonds: 0 }
        : { at: t.at, source: "forecasts", hbar: -t.hbar, shares: 0, bonds: -t.hbar },
  );
  for (const f of forecasts) {
    moves.push({ at: f.sealedAt, source: "forecasts", hbar: f.bond, shares: 0, bonds: f.bond });
    if (f.end) {
      moves.push({ at: f.end.at, source: "forecasts", hbar: 0, shares: 0, bonds: f.end.change });
    }
  }
  moves.sort((a, b) => a.at - b.at);
  return moves;
}

/** The start, every round settled since, and now. Only the last point reads the balances. */
function pointsOf(
  snapshot: Snapshot,
  moves: Move[],
  held: Sources,
  first: number,
  now: number,
): Point[] {
  // The share price over time is not on chain, so past points value the shares at today's price.
  const sharePrice = snapshot.vault.shares ? snapshot.vault.value / snapshot.vault.shares : 1;
  const stateAt = (at: number) => {
    const sum = (pick: (m: Move) => number) =>
      moves.reduce((total, m) => (m.at <= at ? total + pick(m) : total), 0);
    return {
      values: { vault: sum((m) => m.shares) * sharePrice, backings: 0, bonds: sum((m) => m.bonds) },
      put: {
        vault: sum((m) => (m.source === "vault" ? m.hbar : 0)),
        forecasts: sum((m) => (m.source === "forecasts" ? m.hbar : 0)),
      },
      in: sum((m) => Math.max(0, m.hbar)),
    };
  };
  const marks: (Pick<Point, "key" | "label" | "note" | "at" | "now"> & {
    state: ReturnType<typeof stateAt>;
  })[] = [
    {
      key: "start",
      label: whenOf(first),
      note: "Before your first deposit or forecast",
      at: first,
      state: stateAt(first - 1),
    },
    ...sorted(snapshot).flatMap((r) =>
      r.settled && r.settled.at >= first
        ? [
            {
              key: `r${r.n}`,
              label: `Round ${n(r.n)}`,
              note: `Settled at ${whenOf(r.settled.at)}`,
              at: r.settled.at,
              state: stateAt(r.settled.at),
            },
          ]
        : [],
    ),
    { key: "now", label: "Now", at: now, now: true, state: stateAt(Infinity) },
  ];
  return marks.map(({ state, ...mark }, i) => {
    const before = marks[i - 1]?.state ?? state;
    return {
      ...mark,
      values: mark.now ? held : state.values,
      result: {
        vault: state.values.vault - before.values.vault - (state.put.vault - before.put.vault),
        backings: 0,
        forecasts:
          state.values.bonds - before.values.bonds - (state.put.forecasts - before.put.forecasts),
      },
      flow: state.in - before.in,
    };
  });
}

function activityOf(transfers: Transfer[], forecasts: Forecast[]): Activity[] {
  const today = new Date().toDateString();
  const when = (at: number) => {
    const date = new Date(at * 1000);
    return {
      at,
      day: date.toDateString() === today ? "Today" : dayOf(at),
      time: `${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`,
    };
  };
  const list: Activity[] = transfers.map((t, i) =>
    t.kind === "claim"
      ? {
          key: `t${i}`,
          kind: "forecasts",
          ...when(t.at),
          title: "Collected from forecasts",
          detail: "Paid to your wallet",
          amount: t.hbar,
          money: "moved",
        }
      : {
          key: `t${i}`,
          kind: "vault",
          ...when(t.at),
          title: t.kind === "deposit" ? "Deposited into the vault" : "Withdrew from the vault",
          detail: `${fmt(t.shares, 2)} shares at ${fmt(t.hbar / t.shares, 4)} HBAR`,
          amount: t.hbar,
          money: "moved",
          href: "/app/vault",
        },
  );
  for (const f of forecasts) {
    const round = `round ${n(f.n)}`;
    const bond = fmt(f.bond, 2);
    const entry = { key: `f${f.n}`, kind: "forecasts" as const };
    if (!f.end) {
      list.push({
        ...entry,
        ...when(f.sealedAt),
        title:
          f.p === null ? `Forecast sealed, ${round}` : `Forecast ${pct(f.p)} revealed, ${round}`,
        detail: `${bond} HBAR bond`,
        amount: f.bond,
        money: "moved",
        href: "/app/rounds",
      });
      continue;
    }
    const ended = {
      ...entry,
      ...when(f.end.at),
      amount: f.end.change,
      money: "result" as const,
      href: `/app/rounds/${f.n}`,
    };
    if (f.end.how === "scored") {
      list.push({
        ...ended,
        title: `Forecast ${pct(f.end.p)}, ${round}`,
        detail: `${f.end.up ? "Higher" : "Lower"} · score ${f.end.score.toFixed(3)} · ${fmt(f.bond + f.end.change, 2)} of ${bond} HBAR back`,
      });
    } else if (f.end.how === "not revealed") {
      list.push({
        ...ended,
        title: `Forecast not revealed, ${round}`,
        detail: `The ${bond} HBAR bond went to the vault`,
      });
    } else {
      list.push({
        ...ended,
        title: `Forecast called off, ${round}`,
        detail: `The ${bond} HBAR bond came back`,
      });
    }
  }
  list.sort((a, b) => b.at - a.at);
  return list;
}

/** Null for a wallet that has put nothing into the contract. */
export function portfolioOf(snapshot: Snapshot, mine: Mine, now: number): Portfolio | null {
  const forecasts = sorted(snapshot).flatMap((r) => forecastIn(r, mine.account) ?? []);
  const transfers = snapshot.history.transfers.filter((t) => t.account === mine.account);
  const moves = movesOf(transfers, forecasts);
  // The contract holds a sealed bond until it decides, and from then on only a revealed one.
  const out =
    mine.sealed &&
    (snapshot.phase === contractPhase.open ||
      (snapshot.phase === contractPhase.decided && mine.revealed))
      ? mine.bond
      : 0;
  const held: Sources = { vault: mine.worth, backings: 0, bonds: mine.pending + out };
  const total = held.vault + held.bonds;
  if (moves.length === 0 && total === 0) return null;
  const first = moves[0]?.at ?? now;
  return {
    price: snapshot.price.usd,
    total,
    vault: {
      value: mine.worth,
      shares: mine.shares,
      ofVault: snapshot.vault.shares ? mine.shares / snapshot.vault.shares : 0,
    },
    forecasts: { value: held.bonds, pending: mine.pending, last: forecasts.at(-1) ?? null },
    since: first,
    points: pointsOf(snapshot, moves, held, first, now),
    activity: activityOf(transfers, forecasts),
  };
}

export const ranges = [
  { id: "today", label: "Today" },
  { id: "week", label: "7 days" },
  { id: "all", label: "All" },
] as const;
export type Range = (typeof ranges)[number]["id"];

export function pointsFor(range: Range, points: Point[]) {
  const from =
    range === "today"
      ? new Date().setHours(0, 0, 0, 0) / 1000
      : range === "week"
        ? nowSec() - 7 * 86400
        : 0;
  return points.filter((p) => p.now || p.at >= from);
}

export const sinceOf = (range: Range, first: number) =>
  range === "today" ? "today" : range === "week" ? "over 7 days" : `since ${dayOf(first)}`;

/** Gain or loss over the points after the first, by source, and against what was in. */
export function gainOver(points: Point[]) {
  const rest = points.slice(1);
  // Rounded to HBAR's eight decimals, so what adding floats leaves behind can't read as a loss.
  const sum = (pick: (p: Point) => number) =>
    Math.round(rest.reduce((s, x) => s + pick(x), 0) * 1e8) / 1e8;
  const by = {
    vault: sum((x) => x.result.vault),
    backings: sum((x) => x.result.backings),
    forecasts: sum((x) => x.result.forecasts),
  };
  const total = sum(resultOf);
  const base = totalOf(points[0]!) + rest.reduce((s, x) => s + x.flow, 0);
  return { by, total, pct: base > 0 ? total / base : 0 };
}

/**
 * The connected wallet's portfolio. Null until the contract has been read for this wallet; `mine`
 * is null without a wallet, and `portfolio` while the wallet has put nothing in.
 */
export function usePortfolio() {
  const rounds = useRounds();
  const { account } = useWallet();
  const snapshot = rounds?.snapshot;
  const mine = account && snapshot?.mine?.account === account ? snapshot.mine : null;
  const portfolio = useMemo(
    () => (snapshot && mine ? portfolioOf(snapshot, mine, nowSec()) : null),
    [snapshot, mine],
  );
  if (!rounds || (account && !mine)) return null;
  return { rounds, mine, portfolio };
}

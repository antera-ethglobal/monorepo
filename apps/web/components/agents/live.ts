"use client";

import { recordsOf, type Rounds, sorted, useRounds } from "@/components/rounds/live";
import { weightIn } from "@/components/rounds/round";
import { recordLink, topicLink } from "@/lib/chain/deployment";
import type { Named } from "@/lib/chain/ens";
import type { Reason } from "@/lib/chain/history";
import type { Snapshot } from "@/lib/chain/live";

// The Agents page from the contract: everyone who ever sealed a forecast, ranked by track record,
// the judge, and the services named on ENS. The contract has no backers yet (docs/open.md,
// "Backing in the contract"), so every bond is its agent's own.

const startRecord = 0.5;
/** Points on the small track record line. */
const pathPoints = 25;

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const sum = (list: number[]) => list.reduce((total, x) => total + x, 0);

/** One settled round for one agent; `p` and `score` are null when it didn't reveal. */
export type Recent = {
  n: number;
  p: number | null;
  outcome: "Higher" | "Lower";
  score: number | null;
  change: number;
};

export type Agent = {
  /** Its ENS label, or a short address for someone without a name. */
  name: string;
  /** Lowercase EVM address. */
  address: string;
  byHand: boolean;
  rank: number;
  /** Its latest sealed bond. */
  bond: number;
  /** Track record now. */
  record: number;
  history: number[];
  /** Its last ten settled rounds, newest first. */
  recent: Recent[];
  recentChange: number;
  /** Over the rounds in `recent` it revealed in; null when it revealed in none. */
  averageScore: number | null;
  /** Rounds it sealed a forecast in. */
  rounds: number;
  /** The day it first sealed. */
  since: string;
  /** What its bonds gained or lost over every settled round. */
  earned: number;
  /** Share of the open round's crowd: bond × track record against everyone's. */
  weight: number;
  backers: number;
  /** HBAR from backers, part of the bond. */
  backed: number;
  /** HBAR the agent's owner put in; the rest of the bond is `backed`. */
  own: number;
  /** It can't take a seat: its ENS name says pruned, or its track record is under the floor. */
  cut: boolean;
  ens: Named | null;
  /** The ENS label of the agent regrown in its place. */
  replacedBy: string | null;
  /** The price quote its latest forecast bought over x402. */
  paid: Reason["paid"];
};

/** A track record's path for the small line: from 0.50, the last points, never fewer than two. */
function pathOf(steps: { record: number }[]) {
  const path = [startRecord, ...steps.map((s) => s.record)].slice(-pathPoints);
  return path.length > 1 ? path : [startRecord, startRecord];
}

/** Everyone who ever sealed a forecast, ranked by track record. */
export function agentsOf({ snapshot, current, phase, nameOf }: Rounds): Agent[] {
  const rounds = sorted(snapshot);
  const paths = recordsOf(snapshot);
  const names = new Map(
    snapshot.fleet.flatMap((f) =>
      f.address && f.kind === "agent" ? [[f.address.toLowerCase(), f] as const] : [],
    ),
  );
  const addresses = new Set(rounds.flatMap((r) => r.seals.map((s) => s.agent)));

  const agents = [...addresses].map((address) => {
    const played = rounds.flatMap((round) => {
      const seal = round.seals.find((s) => s.agent === address);
      return seal ? [{ round, seal }] : [];
    });
    const settled = played.flatMap(({ round, seal }): Recent[] => {
      if (!round.settled) return [];
      const score = round.scores.find((s) => s.agent === address);
      return [
        {
          n: round.n,
          p: round.reveals.find((x) => x.agent === address)?.p ?? null,
          outcome: round.settled.up ? "Higher" : "Lower",
          score: score?.score ?? null,
          change: score ? score.payout - seal.bond : -seal.bond,
        },
      ];
    });
    const recent = settled.slice(-10);
    recent.reverse();
    const scores = recent.flatMap((r) => (r.score === null ? [] : [r.score]));
    const bond = played.at(-1)!.seal.bond;
    const record = snapshot.records.get(address) ?? startRecord;
    const ens = names.get(address) ?? null;
    const seat = current.forecasters.find((f) => f.address === address);
    const note = played
      .flatMap(({ round }) => snapshot.topic.rounds.get(round.n)?.forecasts.get(address) ?? [])
      .at(-1);
    return {
      name: nameOf(address),
      address,
      byHand: snapshot.fleetKnown && !ens,
      bond,
      record,
      history: pathOf(paths.get(address) ?? []),
      recent,
      recentChange: sum(recent.map((r) => r.change)),
      averageScore: scores.length ? sum(scores) / scores.length : null,
      rounds: played.length,
      since: day.format(new Date(played[0]!.seal.at * 1000)),
      earned: sum(settled.map((r) => r.change)),
      weight: seat ? weightIn(current, seat, phase) : 0,
      backers: 0,
      backed: 0,
      own: bond,
      cut: ens?.status === "pruned" || record < snapshot.rules.pruneBelow,
      ens,
      replacedBy: ens
        ? (snapshot.fleet.find((f) => f.replaces === ens.label)?.label ?? null)
        : null,
      paid: note?.paid ?? null,
    };
  });
  agents.sort((a, b) => b.record - a.record);
  return agents.map((a, i) => ({ ...a, rank: i + 1 }));
}

/** The judge as its card shows it. */
export function refereeOf(snapshot: Snapshot) {
  const rounds = sorted(snapshot);
  const steps = recordsOf(snapshot).get(snapshot.judge) ?? [];
  const record = snapshot.records.get(snapshot.judge) ?? startRecord;
  const history = pathOf(steps);
  const note = rounds.flatMap((r) => snapshot.topic.rounds.get(r.n)?.judge ?? []).at(-1);
  return {
    /** Its ENS name, when it has one. */
    name: snapshot.fleet.find((f) => f.address?.toLowerCase() === snapshot.judge)?.name ?? null,
    model: note?.model ?? "LLM judge",
    /** Its latest reasoning on HCS, or the topic when it wrote none. */
    hcs: note ? recordLink(note.record.timestamp) : topicLink,
    record,
    history,
    trend: history.at(-1)! - history[0]!,
    /** Rounds the line covers. */
    span: Math.min(steps.length, pathPoints - 1),
    /** Its latest bond. */
    bond: rounds.flatMap((r) => r.blend ?? []).at(-1)?.bond ?? 0,
    /** Points it may move the crowd: 15, shrinking with its track record. */
    cap: (15 * record) / (record + 0.5),
    /** What its bonds gained or lost over every round it was scored in. */
    earned: sum(
      rounds.flatMap(({ blend, scores }) => {
        if (!blend) return [];
        const score = scores.find((s) => s.agent === blend.agent);
        return score ? [score.payout - blend.bond] : [];
      }),
    ),
  };
}

export type Referee = ReturnType<typeof refereeOf>;

/** What the Agents page draws; null until the first read is in. */
export function useAgents() {
  const rounds = useRounds();
  if (!rounds) return null;
  return {
    agents: agentsOf(rounds),
    referee: refereeOf(rounds.snapshot),
    services: rounds.snapshot.fleet.filter((f) => f.kind === "service"),
    overview: rounds.overview,
  };
}

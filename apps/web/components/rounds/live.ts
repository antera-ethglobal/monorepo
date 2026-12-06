"use client";

import { useEffect, useMemo, useState } from "react";
import { leadSec, useLive, useNow } from "@/components/live/live";
import { explorer, recordLink, topicLink } from "@/lib/chain/deployment";
import { paymentLink, type RoundRecord } from "@/lib/chain/history";
import { contractPhase, fetchPrints, type Print, type Snapshot } from "@/lib/chain/live";
import type { HcsRecord, PastRoundData } from "./past";
import {
  type Forecaster,
  type PastRound,
  type Phase,
  type PricePoint,
  phaseStart,
  priceFrom,
  type Result,
  type RoundData,
  roundLength,
  shortHash,
} from "./round";

// The contract's rounds in the shape the Rounds view draws: the open round with its clock, every
// settled round, and the totals across them.

const startRecord = 0.5;
const tx = (hash: string) => explorer("transaction", hash);

export type Overview = {
  /** Rounds settled so far. */
  rounds: number;
  /** How often the crowd leaned the way the price went, over the rounds where it leaned at all. */
  crowdRight: number | null;
  /** The vault against just holding, summed over the settled rounds, as a fraction of its value. */
  vaultVsHolding: number;
  /** The day the first round opened: 5 Dec. */
  since: string;
  /** HBAR the agents took as their share of the vault's profit. */
  paidToAgents: number;
};

export type Rounds = {
  snapshot: Snapshot;
  /** The open round, or the last one while the contract waits to be started again. */
  current: RoundData;
  phase: Phase;
  /** Minutes since the round opened, capped at its length. */
  now: number;
  /** Time left in the phase as m:ss. */
  left: string;
  /** The contract is not opening rounds by itself; someone has to start it again. */
  asleep: boolean;
  overview: Overview;
  /** Settled rounds before the current one, newest first. */
  pastRounds: PastRound[];
  /** A settled round with its payouts and records; its price line needs the feed's prints. */
  past: (n: number, prints?: Print[]) => PastRoundData | null;
  /** An address's ENS label, or the address shortened. */
  nameOf: (address: string) => string;
};

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const dayOf = (sec: number) => day.format(new Date(sec * 1000));

/** Time of day, with the day in front when it is not today: 14:24 or 5 Dec 14:24. */
export function whenOf(sec: number) {
  const date = new Date(sec * 1000);
  const time = `${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;
  return date.toDateString() === new Date().toDateString() ? time : `${dayOf(sec)} ${time}`;
}

/** Each agent's track record after every round it was scored in, oldest first. */
export function recordsOf(snapshot: Snapshot) {
  const paths = new Map<string, { n: number; record: number }[]>();
  for (const round of sorted(snapshot)) {
    for (const s of round.scores) {
      const path = paths.get(s.agent) ?? [];
      path.push({ n: round.n, record: s.record });
      paths.set(s.agent, path);
    }
  }
  return paths;
}

/** Every round, oldest first: the history fills in the order the rounds opened. */
export const sorted = (snapshot: Snapshot) => [...snapshot.history.rounds.values()];

/** The feed's prints as a point every 15 seconds; the feed holds its last print until the next. */
function seriesOf(prints: Print[], openedAt: number, until: number): PricePoint[] {
  if (prints.length === 0) return [];
  const points: PricePoint[] = [];
  let i = 0;
  for (let t = priceFrom; t <= until + 1e-9; t += 0.25) {
    const at = openedAt + t * 60;
    while (i + 1 < prints.length && prints[i + 1]!.at <= at) i += 1;
    points.push({ t, price: prints[i]!.usd });
  }
  return points;
}

function modelOf(snapshot: Snapshot) {
  const rounds = sorted(snapshot);
  const paths = recordsOf(snapshot);
  const names = new Map(
    snapshot.fleet.flatMap((f) =>
      f.address && f.kind === "agent" ? [[f.address.toLowerCase(), f.label] as const] : [],
    ),
  );
  const nameOf = (address: string) => names.get(address) ?? shortHash(address);
  const recordBefore = (agent: string, n: number) =>
    paths
      .get(agent)
      ?.filter((step) => step.n < n)
      .at(-1)?.record ?? startRecord;
  // The pool is a testnet pool, so the vault is valued as the contract values it, not by the oracle.
  const value = snapshot.vault.value;

  function dataOf(r: RoundRecord, prints: Print[], until: number): RoundData {
    const minutes = (sec: number) => (sec - r.openedAt) / 60;
    const opened = new Date(r.openedAt * 1000);
    const notes = snapshot.topic.rounds.get(r.n);
    const forecasters: Forecaster[] = r.seals.map((seal) => {
      const reveal = r.reveals.find((x) => x.agent === seal.agent);
      const note = notes?.forecasts.get(seal.agent);
      const href = note?.paid ? paymentLink(note.paid.txId) : null;
      return {
        name: nameOf(seal.agent),
        address: seal.agent,
        byHand: snapshot.fleetKnown && !names.has(seal.agent),
        bond: seal.bond,
        record: recordBefore(seal.agent, r.n),
        p: reveal?.p ?? null,
        early: Boolean(reveal),
        sealedAt: minutes(seal.at),
        hash: seal.hash,
        revealedAt: reveal ? minutes(reveal.at) : null,
        reason: note?.text || undefined,
        paid:
          href && note?.paid ? { hbar: note.paid.hbar, seller: note.paid.seller, href } : undefined,
      };
    });
    forecasters.sort((a, b) => b.record - a.record);
    const judgeAddress = r.blend?.agent ?? snapshot.judge;
    const entryPrice = r.decided?.entryPrice ?? snapshot.price.usd;
    const results = r.settled
      ? {
          agents: new Map<string, Result>(
            forecasters.map((f) => {
              const s = r.scores.find((x) => x.agent === f.address);
              return [
                f.name,
                s
                  ? { score: s.score, change: s.payout - f.bond }
                  : { score: null, change: -f.bond },
              ];
            }),
          ),
          judge: r.blend
            ? (() => {
                const s = r.scores.find((x) => x.agent === r.blend!.agent);
                return s ? { score: s.score, change: s.payout - r.blend!.bond } : null;
              })()
            : { score: null, change: 0 },
        }
      : null;
    return {
      n: r.n,
      opensAt: opened.getHours() * 60 + opened.getMinutes() + opened.getSeconds() / 60,
      entryPrice,
      exitPrice: r.settled?.exitPrice ?? snapshot.price.usd,
      forecasters,
      judge: {
        model: notes?.judge?.model ?? "LLM judge",
        bond: r.blend?.bond ?? 0,
        record: recordBefore(judgeAddress, r.n),
        correction: r.combined ? (r.combined.final - r.combined.crowd) * 100 : 0,
        reasoning:
          notes?.judge?.text ||
          (r.blend
            ? "The judge sent its forecast without a note."
            : "The judge did not answer in time, so the crowd stands."),
        hcs: notes?.judge ? recordLink(notes.judge.record.timestamp) : topicLink,
      },
      prices: seriesOf(prints, r.openedAt, until),
      trade: r.decided?.traded
        ? { side: r.decided.traded > 0 ? "Bought" : "Sold", hbar: Math.abs(r.decided.traded) }
        : null,
      vault: r.settled && value ? r.settled.pnl / value : 0,
      decision: r.combined?.final ?? null,
      target: r.decided?.target ?? null,
      results,
    };
  }

  const settled = rounds.filter((r) => r.settled && r.combined && r.decided);
  const lineOf = (r: RoundRecord): PastRound => ({
    n: r.n,
    outcome: r.settled!.up ? "Higher" : "Lower",
    crowd: r.combined!.crowd,
    decision: r.combined!.final,
    target: r.decided!.target,
    vault: value ? r.settled!.pnl / value : 0,
    settledAt: whenOf(r.settled!.at),
  });

  function recordsFor(r: RoundRecord): HcsRecord[] {
    const notes = snapshot.topic.rounds.get(r.n);
    const minutes = (sec: number) => (sec - r.openedAt) / 60;
    const list: HcsRecord[] = [
      ...r.seals.map((s) => ({
        seq: null,
        at: minutes(s.at),
        kind: "Seal" as const,
        name: nameOf(s.agent),
        href: tx(s.tx),
      })),
      ...r.reveals.map((x) => {
        const note = notes?.forecasts.get(x.agent)?.record;
        return {
          seq: note?.seq ?? null,
          at: minutes(x.at),
          kind: "Reveal" as const,
          name: nameOf(x.agent),
          href: note ? recordLink(note.timestamp) : tx(x.tx),
        };
      }),
    ];
    if (r.blend) {
      const note = notes?.judge?.record;
      list.push({
        seq: note?.seq ?? null,
        at: minutes(r.blend.at),
        kind: "Judge",
        href: note ? recordLink(note.timestamp) : tx(r.blend.tx),
      });
    }
    if (r.decided) {
      const note = notes?.decision;
      list.push({
        seq: note?.seq ?? null,
        at: minutes(r.decided.at),
        kind: "Decide",
        href: note ? recordLink(note.timestamp) : tx(r.decided.tx),
      });
    }
    if (r.settled) {
      const note = notes?.outcome;
      list.push({
        seq: note?.seq ?? null,
        at: minutes(r.settled.at),
        kind: "Settle",
        href: note ? recordLink(note.timestamp) : tx(r.settled.tx),
      });
    }
    return list;
  }

  const past = (n: number, prints: Print[] = []): PastRoundData | null => {
    const r = settled.find((x) => x.n === n);
    if (!r) return null;
    const line = lineOf(r);
    return {
      line,
      data: dataOf(r, prints, roundLength),
      settledAt: line.settledAt,
      vaultValue: value,
      pnl: r.settled!.pnl,
      firstLoss: r.settled!.cover,
      profitShare: r.settled!.carry,
      records: recordsFor(r),
    };
  };

  const leaned = settled.filter((r) => r.combined!.crowd !== 0.5);
  const overview: Overview = {
    rounds: settled.length,
    crowdRight: leaned.length
      ? leaned.filter((r) => r.combined!.crowd > 0.5 === r.settled!.up).length / leaned.length
      : null,
    vaultVsHolding: value ? settled.reduce((sum, r) => sum + r.settled!.pnl, 0) / value : 0,
    since: rounds[0] ? dayOf(rounds[0].openedAt) : "",
    paidToAgents: settled.reduce((sum, r) => sum + r.settled!.carry, 0),
  };

  // The open round, or the last round that got as far as opening when the open one was voided.
  const open = snapshot.history.rounds.get(snapshot.roundId);
  const record = open && !open.voided ? open : rounds.filter((r) => !r.voided).at(-1);
  return { record, dataOf, lineOf, settled, past, overview, nameOf };
}

const mss = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** Where the round stands on the clock: the contract's phase, split by its deadlines. */
function clockOf(snapshot: Snapshot, r: RoundRecord, nowSec: number) {
  const now = Math.min(roundLength, Math.max(0, (nowSec - r.openedAt) / 60));
  if (r.settled) return { phase: "Settle" as Phase, now: roundLength, left: "0:00" };
  if (r.decided) {
    return {
      phase: "Wait" as Phase,
      now: Math.max(phaseStart.Wait, now),
      left: mss(r.decided.settleAfter - nowSec),
    };
  }
  const decideAt = r.revealEnd + snapshot.rules.judgeSec;
  if (nowSec < r.commitEnd) return { phase: "Seal" as Phase, now, left: mss(r.commitEnd - nowSec) };
  if (nowSec < r.revealEnd)
    return { phase: "Reveal" as Phase, now, left: mss(r.revealEnd - nowSec) };
  if (nowSec < decideAt) return { phase: "Judge" as Phase, now, left: mss(decideAt - nowSec) };
  return { phase: "Decide" as Phase, now: phaseStart.Decide, left: "0:00" };
}

/** Everything the app's pages read about rounds; null until the first read is in. */
export function useRounds(): Rounds | null {
  const { snapshot, prints } = useLive();
  const nowSec = useNow();
  const model = useMemo(() => (snapshot ? modelOf(snapshot) : null), [snapshot]);
  const record = model?.record;
  const clock = snapshot && record ? clockOf(snapshot, record, nowSec) : null;
  // The price line grows a point every 15 seconds.
  const until = clock ? Math.floor(clock.now * 4) / 4 : 0;
  const current = useMemo(
    () => (model && record ? model.dataOf(record, prints, until) : null),
    [model, record, prints, until],
  );
  const pastRounds = useMemo(() => {
    if (!model || !record) return [];
    const lines = model.settled.filter((r) => r.n < record.n).map(model.lineOf);
    lines.reverse();
    return lines;
  }, [model, record]);
  if (!snapshot || !model || !record || !current || !clock) return null;
  return {
    snapshot,
    current,
    ...clock,
    asleep:
      !snapshot.running &&
      snapshot.phase !== contractPhase.open &&
      snapshot.phase !== contractPhase.decided,
    overview: model.overview,
    pastRounds,
    past: model.past,
    nameOf: model.nameOf,
  };
}

/** Chainlink's prints around a settled round, for its price line; empty until they are read. */
export function usePrints(openedAt: number | null) {
  const [prints, setPrints] = useState<Print[]>([]);
  useEffect(() => {
    if (openedAt === null) return;
    let stale = false;
    void fetchPrints(openedAt - leadSec, openedAt + roundLength * 60)
      .then((list) => {
        if (!stale) setPrints(list);
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [openedAt]);
  return prints;
}

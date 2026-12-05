import {
  crowdOf,
  type Forecaster,
  forecasters,
  judge,
  type Phase,
  phases,
  prices,
  round,
  target,
  trade,
} from "./mock";

// One round's facts and everything the Rounds view derives from them, so the live round and a past
// round draw through the same functions. Kept free of client code so server pages can use it too.

export type PricePoint = { t: number; price: number };

export type RoundData = {
  n: number;
  /** Opening time in minutes after midnight. */
  opensAt: number;
  entryPrice: number;
  exitPrice: number;
  forecasters: Forecaster[];
  judge: typeof judge;
  /** Chainlink HBAR/USD every 15 seconds, in minutes from opening. */
  prices: PricePoint[];
  trade: { side: string; hbar: number };
  /** The vault against just holding over the round, as a fraction. */
  vault: number;
};

/** The live round of the mock. */
export const current: RoundData = {
  n: round.n,
  opensAt: round.opensAt.h * 60 + round.opensAt.m,
  entryPrice: round.entryPrice,
  exitPrice: round.exitPrice,
  forecasters,
  judge,
  prices,
  trade,
  vault: (target - 0.5) * (round.exitPrice / round.entryPrice - 1),
};

export const after = (phase: Phase, other: Phase) => phases.indexOf(phase) >= phases.indexOf(other);

/** Time of day for minutes since a round opened, with seconds: 14:02:24. */
export function timeAt(opensAt: number, minutes: number) {
  const total = Math.round((opensAt + minutes) * 60);
  const day = ((total % 86400) + 86400) % 86400;
  const h = Math.floor(day / 3600);
  const m = Math.floor((day % 3600) / 60);
  const s = day % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function revealedIn(r: RoundData, phase: Phase) {
  return r.forecasters.filter((f) => {
    if (f.p === null) return false;
    if (phase === "Seal") return false;
    if (phase === "Reveal") return f.early;
    return true;
  });
}

export const decisionOf = (r: RoundData) =>
  crowdOf(revealedIn(r, "Judge"))! + r.judge.correction / 100;
export const outcomeOf = (r: RoundData): 0 | 1 => (r.exitPrice > r.entryPrice ? 1 : 0);
export const judgeCapOf = (r: RoundData) => 15 * r.judge.record;

/**
 * What each bond gains or loses if HBAR ends higher (1) or lower (0); the judge too. The round's
 * average score is weighted by bond, as in Lambert's mechanism, so the revealed bonds only move
 * between agents.
 */
export function projectedIn(r: RoundData, outcome: 0 | 1) {
  const revealed = revealedIn(r, "Judge");
  const score = (p: number) => 1 - (p - outcome) ** 2;
  const bonded = revealed.reduce((sum, f) => sum + f.bond, 0);
  const avg = revealed.reduce((sum, f) => sum + f.bond * score(f.p!), 0) / bonded;
  return {
    agents: new Map(
      r.forecasters.map((f) => [f.name, f.p === null ? -f.bond : f.bond * (score(f.p) - avg)]),
    ),
    judge: r.judge.bond * (score(decisionOf(r)) - avg),
  };
}

/** Scores and bond changes once the round settles; an agent that didn't reveal loses its bond. */
export function settledIn(r: RoundData) {
  const outcome = outcomeOf(r);
  const changes = projectedIn(r, outcome);
  return {
    agents: r.forecasters.map((f) => ({
      ...f,
      score: f.p === null ? null : 1 - (f.p - outcome) ** 2,
      change: changes.agents.get(f.name)!,
    })),
    judge: { score: 1 - (decisionOf(r) - outcome) ** 2, change: changes.judge },
  };
}

/** Each agent's share of the crowd: bond × track record over everyone who counts in this phase. */
export function weightIn(r: RoundData, f: Forecaster, phase: Phase) {
  const pool = phase === "Seal" || phase === "Reveal" ? r.forecasters : revealedIn(r, "Judge");
  const total = pool.reduce((sum, a) => sum + a.bond * a.record, 0);
  return pool.includes(f) ? (f.bond * f.record) / total : 0;
}

/** The round in one object at a phase; null means "not known yet in this phase". */
export function stateAt(r: RoundData, phase: Phase) {
  const revealed = revealedIn(r, phase);
  return {
    revealed,
    sealedCount: phase === "Seal" ? r.forecasters.length : r.forecasters.length - revealed.length,
    crowd: phase === "Seal" ? null : crowdOf(revealed),
    crowdFinal: after(phase, "Judge"),
    correction: after(phase, "Decide") ? r.judge.correction : null,
    decision: after(phase, "Decide") ? decisionOf(r) : null,
    entry: after(phase, "Decide") ? r.entryPrice : null,
    exit: phase === "Settle" ? r.exitPrice : null,
    settled: phase === "Settle",
  };
}

/** Chainlink's price at a moment, interpolated between the 15-second points. */
export function priceIn(r: RoundData, t: number) {
  const list = r.prices;
  const i = Math.max(0, Math.min(list.length - 1, Math.floor((t - list[0]!.t) / 0.25)));
  const a = list[i]!;
  const b = list[Math.min(list.length - 1, i + 1)]!;
  if (b.t === a.t) return a.price;
  return a.price + ((b.price - a.price) * (t - a.t)) / (b.t - a.t);
}

export function priceRangeOf(r: RoundData) {
  const all = r.prices.map((p) => p.price);
  return { min: Math.min(...all), max: Math.max(...all) };
}

function seedOf(name: string) {
  let h = 2166136261;
  for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** A stable number in [0, 1) for a key, for mock data that should not change between renders. */
export const noise = (key: string) => seedOf(key) / 2 ** 32;

/** When an agent sealed (during Seal) and revealed (during Reveal), in minutes from opening. */
export const sealedAt = (name: string) => 0.1 + (seedOf(name) % 200) / 100;
export const revealTime = (name: string) => 4.05 + (seedOf(name + "r") % 160) / 100;

/** A short, stable stand-in for the hash an agent sealed. */
export function hashOf(name: string) {
  const h = seedOf(name);
  const tail = Math.imul(h ^ 0x9e3779b9, 2654435761) >>> 0;
  return `0x${(h >>> 0).toString(16).padStart(8, "0").slice(0, 4)}…${tail.toString(16).padStart(8, "0").slice(-4)}`;
}

/** The key an agent's seal and reveal are drawn from: its name in the live round, name and round before. */
export const agentKey = (r: RoundData, name: string) => (r.n === round.n ? name : `${name}#${r.n}`);

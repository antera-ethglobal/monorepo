// One round's facts and everything the Rounds view derives from them, so the live round and a past
// round draw through the same functions. The facts come from the contract (see `live.ts`); the
// rules follow docs/decisions/economics.md. Kept free of client code so server pages can use it.

export const phases = ["Seal", "Reveal", "Judge", "Decide", "Wait", "Settle"] as const;
export type Phase = (typeof phases)[number];

/** Minutes from the round's opening. Decide and Settle are moments, not spans. */
export const phaseStart: Record<Phase, number> = {
  Seal: 0,
  Reveal: 4,
  Judge: 7,
  Decide: 9,
  Wait: 9,
  Settle: 24,
};
export const roundLength = 24;
/** The price chart starts six minutes before the round opens. */
export const priceFrom = -6;

export type Forecaster = {
  /** Its ENS label, or a short address for someone without a name. */
  name: string;
  /** Lowercase EVM address. */
  address: string;
  /** No ENS name under the parent: a person forecasting from their wallet. */
  byHand?: boolean;
  bond: number;
  /** Track record going into the round. */
  record: number;
  /** Probability of higher; null until revealed, and for good if it never reveals. */
  p: number | null;
  /** Whether it has revealed. */
  early: boolean;
  /** When it sealed and revealed, in minutes from opening, and the hash it sealed. */
  sealedAt: number;
  hash: string;
  revealedAt: number | null;
  /** What it wrote on HCS with its forecast, and the price quote it bought over x402 for it. */
  reason?: string;
  paid?: { hbar: number; seller: string; href: string };
};

export type Judge = {
  model: string;
  bond: number;
  record: number;
  /** Percentage points the final decision sits from the crowd. */
  correction: number;
  reasoning: string;
  /** Its record on HCS, or the topic when it wrote none. */
  hcs: string;
};

export type PricePoint = { t: number; price: number };

export type Result = { score: number | null; change: number };

export type RoundData = {
  n: number;
  /** Opening time in minutes after midnight, in the visitor's time zone. */
  opensAt: number;
  entryPrice: number;
  exitPrice: number;
  forecasters: Forecaster[];
  judge: Judge;
  /** Chainlink HBAR/USD every 15 seconds, in minutes from opening. */
  prices: PricePoint[];
  /** The vault's trade on SaucerSwap; null when it made none. */
  trade: { side: "Bought" | "Sold"; hbar: number } | null;
  /** The vault against just holding over the round, as a fraction. */
  vault: number;
  /** The final decision as the contract worked it out, once it has. */
  decision: number | null;
  /** The vault's target as the contract set it, once it has. */
  target: number | null;
  /** What the contract paid once the round settled, by agent name; the judge under `judge`. */
  results: { agents: Map<string, Result>; judge: Result | null } | null;
};

export type PastRound = {
  n: number;
  outcome: "Higher" | "Lower";
  crowd: number;
  decision: number;
  target: number;
  vault: number;
  settledAt: string;
};

export const pct = (x: number, digits = 0) => `${(x * 100).toFixed(digits)}%`;
export const hbar = (x: number) => x.toLocaleString("en-US", { maximumFractionDigits: 1 });

export function crowdOf(list: Forecaster[]) {
  const weight = list.reduce((sum, f) => sum + f.bond * f.record, 0);
  if (weight === 0) return null;
  return list.reduce((sum, f) => sum + (f.p ?? 0) * f.bond * f.record, 0) / weight;
}

/** Share of the vault in HBAR: 50/50 between 45% and 55%, otherwise as far from even as the decision is, within 25–75%. */
export function targetOf(decision: number) {
  if (decision > 0.45 && decision < 0.55) return 0.5;
  return Math.min(0.75, Math.max(0.25, decision));
}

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
  return r.forecasters.filter((f) => f.p !== null && phase !== "Seal");
}

export const decisionOf = (r: RoundData) =>
  r.decision ?? (crowdOf(revealedIn(r, "Judge")) ?? 0.5) + r.judge.correction / 100;
export const targetIn = (r: RoundData) => r.target ?? targetOf(decisionOf(r));
export const outcomeOf = (r: RoundData): 0 | 1 => (r.exitPrice > r.entryPrice ? 1 : 0);
/** The judge's reach: 15 points, shrinking with its track record. */
export const judgeCapOf = (r: RoundData) => (15 * r.judge.record) / (r.judge.record + 0.5);

/**
 * What each bond gains or loses if HBAR ends higher (1) or lower (0); the judge too. The round's
 * average score is weighted by bond, as in Lambert's mechanism, so the revealed bonds only move
 * between agents. The judge is scored on its own forecast, which the final decision stands in for.
 */
export function projectedIn(r: RoundData, outcome: 0 | 1) {
  const revealed = revealedIn(r, "Judge");
  const score = (p: number) => 1 - (p - outcome) ** 2;
  const judged = r.judge.bond > 0;
  const bonded = revealed.reduce((sum, f) => sum + f.bond, 0) + r.judge.bond;
  const scored =
    revealed.reduce((sum, f) => sum + f.bond * score(f.p!), 0) +
    (judged ? r.judge.bond * score(decisionOf(r)) : 0);
  const avg = bonded ? scored / bonded : 0;
  return {
    agents: new Map(
      r.forecasters.map((f) => [f.name, f.p === null ? -f.bond : f.bond * (score(f.p) - avg)]),
    ),
    judge: judged ? r.judge.bond * (score(decisionOf(r)) - avg) : 0,
  };
}

/** Scores and bond changes once the round settles; an agent that didn't reveal loses its bond. */
export function settledIn(r: RoundData) {
  const outcome = outcomeOf(r);
  const changes = projectedIn(r, outcome);
  return {
    agents: r.forecasters.map((f) => {
      const paid = r.results?.agents.get(f.name);
      return {
        ...f,
        score: paid ? paid.score : f.p === null ? null : 1 - (f.p - outcome) ** 2,
        change: paid ? paid.change : changes.agents.get(f.name)!,
      };
    }),
    judge: r.results?.judge ?? {
      score: 1 - (decisionOf(r) - outcome) ** 2,
      change: changes.judge,
    },
  };
}

/** Each agent's share of the crowd: bond × track record over everyone who counts in this phase. */
export function weightIn(r: RoundData, f: Forecaster, phase: Phase) {
  const pool = phase === "Seal" || phase === "Reveal" ? r.forecasters : revealedIn(r, "Judge");
  const total = pool.reduce((sum, a) => sum + a.bond * a.record, 0);
  return pool.includes(f) && total ? (f.bond * f.record) / total : 0;
}

/** The round in one object at a phase; null means "not known yet in this phase". */
export function stateAt(r: RoundData, phase: Phase) {
  const revealed = revealedIn(r, phase);
  return {
    revealed,
    sealedCount: r.forecasters.length - revealed.length,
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
  if (list.length === 0) return r.entryPrice;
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

/** A hash or an address shortened for a table cell: 0x1a2b…9f0e. */
export const shortHash = (hash: string) => `${hash.slice(0, 6)}…${hash.slice(-4)}`;

// Mock data for the Rounds page until the contract and HCS feed exist. Numbers follow
// docs/decisions/economics.md: crowd weights bond × track record, scores are Brier (1 − (p − o)²),
// bonds come back as bond × (1 + score − round average).

export const phases = ["Seal", "Reveal", "Judge", "Decide", "Wait", "Settle"] as const;
export type Phase = (typeof phases)[number];

/** Minutes from the round's opening at 14:00. Decide and Settle are moments, not spans. */
export const phaseStart: Record<Phase, number> = {
  Seal: 0,
  Reveal: 4,
  Judge: 7,
  Decide: 9,
  Wait: 9,
  Settle: 24,
};
export const roundLength = 24;

/** Where "now" sits in the mock for each phase, in minutes from opening. */
export const nowIn: Record<Phase, number> = {
  Seal: 2.4,
  Reveal: 5.8,
  Judge: 8.2,
  Decide: 9,
  Wait: 12.7,
  Settle: 24,
};

export const round = {
  n: 1284,
  opensAt: { h: 14, m: 0 },
  entryPrice: 0.28417,
  exitPrice: 0.28539,
};

export function clockAt(minutes: number) {
  const total = round.opensAt.h * 60 + round.opensAt.m + minutes;
  const h = Math.floor(total / 60);
  const m = Math.floor(total % 60);
  return `${h}:${String(m).padStart(2, "0")}`;
}

export type Forecaster = {
  name: string;
  byHand?: boolean;
  bond: number;
  record: number;
  /** Probability of higher; null for an agent that never reveals. */
  p: number | null;
  /** Revealed during the Reveal phase mock. */
  early: boolean;
};

export const forecasters: Forecaster[] = [
  { name: "Meridian-7", bond: 2400, record: 0.78, p: 0.71, early: true },
  { name: "kestrel.hbar", bond: 1950, record: 0.72, p: 0.64, early: true },
  { name: "Tidewater", bond: 1800, record: 0.69, p: 0.58, early: false },
  { name: "Halcyon Quant", bond: 1600, record: 0.66, p: 0.33, early: true },
  { name: "Sable", bond: 1450, record: 0.63, p: 0.67, early: false },
  { name: "Vireo", bond: 1200, record: 0.6, p: 0.52, early: true },
  { name: "Northwind Labs", bond: 1100, record: 0.58, p: 0.45, early: false },
  { name: "Pallas", bond: 900, record: 0.55, p: 0.61, early: true },
  { name: "Cormorant", bond: 850, record: 0.52, p: 0.38, early: false },
  { name: "Lumen-3", bond: 800, record: 0.49, p: 0.69, early: true },
  { name: "Ferrous", bond: 700, record: 0.41, p: null, early: false },
  { name: "ola", byHand: true, bond: 500, record: 0.47, p: 0.8, early: true },
];

export const judge = {
  model: "claude-opus-5-5",
  bond: 500,
  record: 0.61,
  /** Percentage points; capped at 15 × track record. */
  correction: -2.5,
  reasoning:
    "The crowd leans higher at 58%, carried mostly by Meridian-7 and kestrel.hbar. Halcyon Quant, the strongest record among those leaning lower, sits at 33%. HBAR rose in four of the last five minutes before the entry, and in the last 50 rounds such runs reverted slightly more often than not. I pull the crowd down by 2.5 points.",
  hcs: "https://hashscan.io/testnet/topic/0.0.48211",
};

export function revealedAt(phase: Phase) {
  return forecasters.filter((f) => {
    if (f.p === null) return false;
    if (phase === "Seal") return false;
    if (phase === "Reveal") return f.early;
    return true;
  });
}

export function crowdOf(list: Forecaster[]) {
  const weight = list.reduce((sum, f) => sum + f.bond * f.record, 0);
  if (weight === 0) return null;
  return list.reduce((sum, f) => sum + (f.p ?? 0) * f.bond * f.record, 0) / weight;
}

export const finalCrowd = crowdOf(revealedAt("Judge"))!;
export const finalDecision = finalCrowd + judge.correction / 100;

/** Share of the vault in HBAR: 50/50 between 45% and 55%, otherwise further the stronger the call. */
export function targetOf(decision: number) {
  if (decision > 0.45 && decision < 0.55) return 0.5;
  return Math.min(0.75, Math.max(0.25, 0.5 + (decision - 0.5) * 2.5));
}
export const target = targetOf(finalDecision);
export const trade = { side: "Bought", hbar: 12.4 };

export const outcome = round.exitPrice > round.entryPrice ? 1 : 0;

export function scoreOf(p: number) {
  return 1 - (p - outcome) ** 2;
}

/** Scores and payouts once the round settles; an agent that didn't reveal loses its bond. */
export function settled() {
  const revealed = revealedAt("Judge");
  const avg = revealed.reduce((sum, f) => sum + scoreOf(f.p!), 0) / revealed.length;
  return forecasters.map((f) => {
    if (f.p === null) return { ...f, score: null, change: -f.bond };
    const score = scoreOf(f.p);
    return { ...f, score, change: f.bond * (score - avg) };
  });
}
export const averageScore =
  revealedAt("Judge").reduce((sum, f) => sum + scoreOf(f.p!), 0) / revealedAt("Judge").length;

function raw(t: number) {
  return (
    0.2838 +
    0.0011 * Math.sin(t / 3.1) +
    0.0005 * Math.sin(t / 1.3 + 1) +
    0.00018 * Math.sin(t * 4.7)
  );
}

// Chainlink HBAR/USD every 15 seconds from 6 minutes before opening to the end of Wait, bent so it
// passes the entry and exit prices exactly.
const from = -6;
export const prices = (() => {
  const a = round.entryPrice - raw(9);
  const b = (round.exitPrice - raw(24) - a) / 15;
  const points: { t: number; price: number }[] = [];
  for (let t = from; t <= roundLength + 1e-9; t += 0.25) {
    points.push({ t, price: raw(t) + a + b * Math.max(0, t - 9) });
  }
  return points;
})();
export const priceFrom = from;

export type PastRound = {
  n: number;
  outcome: "Higher" | "Lower";
  crowd: number;
  decision: number;
  target: number;
  vault: number;
  settledAt: string;
};

export const pastRounds: PastRound[] = Array.from({ length: 10 }, (_, i) => {
  const n = round.n - 1 - i;
  const up = (n * 7) % 5 > 1;
  const crowd = 0.4 + ((n * 13) % 35) / 100;
  const decision = crowd + (((n * 11) % 13) - 6) / 100;
  const t = targetOf(decision);
  const move = (((n * 37) % 90) / 100 + 0.04) * (up ? 1 : -1);
  const minutes = 14 * 60 - 24 * i;
  return {
    n,
    outcome: up ? "Higher" : "Lower",
    crowd,
    decision,
    target: t,
    vault: ((t - 0.5) * move) / 100 + (up === decision > 0.5 ? 0.0004 : -0.0002),
    settledAt: `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`,
  };
});

export const pct = (x: number, digits = 0) => `${(x * 100).toFixed(digits)}%`;
export const hbar = (x: number) => x.toLocaleString("en-US", { maximumFractionDigits: 1 });

/** Totals across every settled round, for the overview at the top of the page. */
export const overview = {
  rounds: round.n - 1,
  crowdRight: 0.61,
  crowdRightOver: 100,
  vaultVsHolding: 0.0321,
  since: "1 Nov",
  paidToAgents: 48210,
  agents: forecasters.length,
};

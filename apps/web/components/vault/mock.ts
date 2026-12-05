import {
  clockAt,
  nowIn,
  overview,
  type Phase,
  pastRounds,
  phaseStart,
  round,
  target,
  trade,
} from "@/components/rounds/mock";
import { pastRound, payoutsOf } from "@/components/rounds/past";
import { after, current, noise, priceIn } from "@/components/rounds/round";

// Mock data for the Vault page until the contract exists, built on the Rounds mock: the same live
// round, target, trade and past rounds, so the two pages agree. The rules follow
// docs/decisions/economics.md: the vault stays between 25% and 75% HBAR, a trade is 1 to 20 HBAR,
// the agents take 20% of a profit against holding, and a loss comes out of the round's bonds
// first, up to 20% of them.

export const minAmount = 1;
export const opensAgainAt = clockAt(phaseStart.Settle);
export const decideAt = clockAt(phaseStart.Decide);

/** What the vault held before this round's trade. */
const before = { hbar: 14_509.4, usdc: 3_035.12 };
/** The vault's value in HBAR at the live round's entry price; a trade at that price leaves it as it is. */
const valueAtEntry = before.hbar + before.usdc / round.entryPrice;
/** About 25,190 HBAR in value at the entry price, so a share is worth a little over 1 HBAR. */
const totalShares = 24_310;
const liveBonds = current.forecasters.reduce((sum, f) => sum + f.bond, 0);

/** The visitor's own position, as the wallet mock starts it. */
export const startingVisitor = { shares: 402.18, deposited: 400, wallet: 1_240.5, walletUsdc: 0 };
export type Visitor = typeof startingVisitor;

/** Money the visitor moved in or out in this session, applied to the vault on top of the mock. */
export type Moves = { hbar: number; usdc: number; shares: number };
export const noMoves: Moves = { hbar: 0, usdc: 0, shares: 0 };

/** The vault at a phase of the live round: holdings, mix, value, target and share price. */
export function vaultAt(phase: Phase, moves: Moves = noMoves) {
  const traded = after(phase, "Wait");
  const hbar = before.hbar + (traded ? trade.hbar : 0) + moves.hbar;
  const usdc = before.usdc - (traded ? trade.hbar * round.entryPrice : 0) + moves.usdc;
  const price = phase === "Settle" ? round.exitPrice : priceIn(current, nowIn[phase]);
  const usd = hbar * price + usdc;
  const value = usd / price;
  const shares = totalShares + moves.shares;
  return {
    hbar,
    usdc,
    price,
    usd,
    /** Value in HBAR at the current price. */
    value,
    /** Share of the value in HBAR. */
    mix: (hbar * price) / usd,
    target: after(phase, "Decide") ? target : null,
    traded,
    shares,
    sharePrice: value / shares,
  };
}
export type Vault = ReturnType<typeof vaultAt>;

export type RoundResult = {
  n: number;
  /** The vault against holding, as a fraction. */
  pct: number;
  /** The same in HBAR. */
  hbar: number;
  /** HBAR the agents took (20% of a profit), or the bonds paid (first loss). */
  toAgents: number;
  fromBonds: number;
  settled: boolean;
};

/**
 * The live round against holding: what it would be if it ended now (Wait), or what it was
 * (Settle), worked out as the Rounds page does. In HBAR it is taken on the vault's value at the
 * entry, as a past round's is on its value at Decide.
 */
export function liveResult(phase: Phase): RoundResult | null {
  if (phase !== "Wait" && phase !== "Settle") return null;
  const price = phase === "Settle" ? round.exitPrice : priceIn(current, nowIn[phase]);
  const pct = (target - 0.5) * (price / round.entryPrice - 1);
  const hbar = pct * valueAtEntry;
  return {
    n: round.n,
    pct,
    hbar,
    toAgents: hbar > 0 ? 0.2 * hbar : 0,
    fromBonds: hbar < 0 ? Math.min(-hbar, 0.2 * liveBonds) : 0,
    settled: phase === "Settle",
  };
}

/** The last ten settled rounds, oldest first, as their /app/rounds/[n] pages pay them out. */
export const pastResults: RoundResult[] = pastRounds.map((_, i) => {
  // `pastRounds` runs newest first.
  const r = pastRounds.at(-1 - i)!;
  const p = payoutsOf(pastRound(r.n)!);
  return {
    n: r.n,
    pct: r.vault,
    hbar: p.result,
    toAgents: p.profitShare,
    fromBonds: p.firstLoss,
    settled: true,
  };
});

/** The vault against holding since 1 Nov, one point a day, ending at the Rounds page's figure. */
export const history = (() => {
  const days = 36;
  const end = overview.vaultVsHolding;
  return Array.from({ length: days }, (_, i) => {
    const t = i / (days - 1);
    const wobble =
      Math.sin(t * Math.PI) *
      (0.006 * Math.sin(i / 2.3) + 0.004 * (noise(`vault-day-${i}`) - 0.5) - 0.004);
    const date = new Date(Date.UTC(2026, 10, 1 + i));
    return {
      label: date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
      pct: end * t ** 1.15 + wobble,
    };
  });
})();
export const since = overview.since;

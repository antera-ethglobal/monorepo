"use client";

import { useMemo } from "react";
import { useWallet } from "@/components/live/wallet";
import { sorted, useRounds, whenOf } from "@/components/rounds/live";
import { phaseStart, type RoundData, targetIn, timeAt } from "@/components/rounds/round";
import type { Snapshot } from "@/lib/chain/live";

// The Vault page's numbers from the contract: what the vault holds and is worth, the open round's
// target and trade, the connected wallet's share, and each settled round's result against holding.

/** The vault's holdings, its value in HBAR as the contract prices it, its mix and its share price. */
export function vaultOf(snapshot: Snapshot) {
  const { hbar, usdc, value, shares } = snapshot.vault;
  // The contract values the USDC on its testnet SaucerSwap pool, which trades far from Chainlink's
  // price, so the pool's price is taken back out of that value.
  const price = value > hbar ? usdc / (value - hbar) : null;
  return {
    hbar,
    usdc,
    /** USDC per HBAR on the pool; null while the vault holds no USDC. */
    price,
    /** The value in USDC at the pool's price. */
    usd: price === null ? null : value * price,
    value,
    /** Share of the value in HBAR. */
    mix: value ? hbar / value : 0,
    shares,
    // The first deposit mints one share per HBAR.
    sharePrice: shares ? value / shares : 1,
  };
}

export type Vault = ReturnType<typeof vaultOf> & {
  /** This round's target, once the contract has decided it. */
  target: number | null;
  /** The trade that decision made; null before it, and when the vault made no trade. */
  trade: RoundData["trade"];
};

export type Visitor = {
  shares: number;
  /** The same in the contract's units, which a withdrawal is sent in. */
  shareUnits: bigint;
  /** What the shares are worth in HBAR now. */
  worth: number;
  /** HBAR deposited less HBAR withdrawn. */
  deposited: number;
  /** HBAR in the wallet. */
  wallet: number;
};

/** The connected wallet's share of the vault; null without a wallet. */
export function visitorOf(snapshot: Snapshot): Visitor | null {
  const mine = snapshot.mine;
  if (!mine) return null;
  const account = mine.account.toLowerCase();
  const deposited = snapshot.history.transfers.reduce((sum, t) => {
    if (t.account !== account) return sum;
    if (t.kind === "deposit") return sum + t.hbar;
    if (t.kind === "withdraw") return sum - t.hbar;
    return sum;
  }, 0);
  return {
    shares: mine.shares,
    shareUnits: mine.shareUnits,
    worth: mine.worth,
    deposited,
    wallet: mine.wallet,
  };
}

export type RoundResult = {
  n: number;
  /** The vault against holding, as a fraction of its value. */
  pct: number;
  /** The same in HBAR. */
  hbar: number;
  /** HBAR the agents took as their share of a profit, or the bonds paid as first loss. */
  toAgents: number;
  fromBonds: number;
  settledAt: string;
};

/** Every settled round's result, oldest first. The contract only knows a result once it settles. */
export function resultsOf(snapshot: Snapshot): RoundResult[] {
  const value = snapshot.vault.value;
  return sorted(snapshot).flatMap((r) =>
    r.settled
      ? [
          {
            n: r.n,
            pct: value ? r.settled.pnl / value : 0,
            hbar: r.settled.pnl,
            toAgents: r.settled.carry,
            fromBonds: r.settled.cover,
            settledAt: whenOf(r.settled.at),
          },
        ]
      : [],
  );
}

export type HistoryPoint = { label: string; pct: number };

/** The vault against holding as it adds up round by round, from 0% on the day of the first round. */
export function historyOf(results: RoundResult[], since: string): HistoryPoint[] {
  let sum = 0;
  return [
    { label: since, pct: 0 },
    ...results.map((r) => {
      sum += r.pct;
      return { label: `after round ${r.n}`, pct: sum };
    }),
  ];
}

export type OpenRound = {
  n: number;
  /** Times of day without seconds: when Decide sets the target, and when the round settles. */
  decideAt: string;
  opensAgainAt: string;
  /** Its result against holding, once it has settled. */
  result: RoundResult | null;
};

/** Everything the Vault page draws; null until the first read is in. */
export function useVault() {
  const rounds = useRounds();
  const { account } = useWallet();
  const snapshot = rounds?.snapshot;
  const results = useMemo(() => (snapshot ? resultsOf(snapshot) : []), [snapshot]);
  if (!rounds) return null;
  const { current, phase, overview } = rounds;
  const hm = (minutes: number) => timeAt(current.opensAt, minutes).slice(0, -3);
  const last = results.at(-1);
  const vault: Vault = {
    ...vaultOf(rounds.snapshot),
    target: current.target === null ? null : targetIn(current),
    trade: current.trade,
  };
  const round: OpenRound = {
    n: current.n,
    decideAt: hm(phaseStart.Decide),
    opensAgainAt: hm(phaseStart.Settle),
    result: last?.n === current.n ? last : null,
  };
  return {
    phase,
    round,
    vault,
    // After the wallet switches accounts the snapshot holds the last account's share until the
    // next read, and a withdrawal must not be worked out from it.
    visitor: rounds.snapshot.mine?.account === account ? visitorOf(rounds.snapshot) : null,
    /** The last ten settled rounds, oldest first. */
    pastResults: results.slice(-10),
    history: historyOf(results, overview.since),
    since: overview.since,
    /** The agents' part of a profit against holding, as a fraction. */
    profitShare: rounds.snapshot.rules.profitShare,
  };
}

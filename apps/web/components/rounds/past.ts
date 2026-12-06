import { type PastRound, type RoundData, settledIn } from "./round";

// A settled round as /app/rounds/[n] shows it: the round itself, where its money went and its
// records, each linking to HashScan.

export type HcsRecord = {
  /** Its number on the HCS topic; null for a contract transaction that has no record there. */
  seq: number | null;
  /** Minutes from the round's opening. */
  at: number;
  kind: "Seal" | "Reveal" | "Judge" | "Decide" | "Settle";
  /** The agent, for seals and reveals. */
  name?: string;
  href: string;
};

export type PastRoundData = {
  line: PastRound;
  data: RoundData;
  settledAt: string;
  /** The vault's value at Decide, in HBAR. */
  vaultValue: number;
  /** The vault against holding, the first loss the bonds paid and the profit share they got, in HBAR. */
  pnl: number;
  firstLoss: number;
  profitShare: number;
  records: HcsRecord[];
};

const sum = (list: number[]) => list.reduce((total, x) => total + x, 0);

/** Where the round's money went: bonds by score, then the vault's side. */
export function payoutsOf(past: PastRoundData) {
  const { data } = past;
  const settled = settledIn(data);
  const revealed = settled.agents.filter((a) => a.score !== null);
  const missed = settled.agents.filter((a) => a.score === null);
  const forfeited = sum(missed.map((a) => a.bond));
  return {
    settled,
    agents: {
      in: sum(settled.agents.map((a) => a.bond)),
      change: sum(settled.agents.map((a) => a.change)),
    },
    judge: settled.judge,
    paidBack: sum(revealed.map((a) => a.bond + a.change)),
    forfeited,
    result: past.pnl,
    profitShare: past.profitShare,
    firstLoss: past.firstLoss,
    firstLossCap: 0.2 * (sum(revealed.map((a) => a.bond)) + data.judge.bond),
    depositors: past.pnl - past.profitShare + past.firstLoss + forfeited,
  };
}

import { decodeEventLog, type Hex, parseAbi } from "viem";
import { HEDERA } from "./deployment";

// Everything that ever happened in the rounds contract, read from the mirror node: the contract's
// event logs (seals, reveals, the judge, decisions, scores, payouts, deposits) and the records the
// agents wrote to the HCS topic (their reasons, the judge's reasoning). Both only grow, so a later
// read asks only for what came after the last one.

const events = parseAbi([
  "event Deposited(address indexed depositor, uint256 amount, uint256 sharesMinted)",
  "event Withdrawn(address indexed depositor, uint256 amount, uint256 sharesBurned)",
  "event RoundOpened(uint256 indexed roundId, uint256 commitEnd, uint256 revealEnd)",
  "event Committed(uint256 indexed roundId, address indexed agent, bytes32 commitHash, uint256 bond)",
  "event Revealed(uint256 indexed roundId, address indexed agent, uint256 probBps)",
  "event Forfeited(uint256 indexed roundId, address indexed agent, uint256 bond)",
  "event Blended(uint256 indexed roundId, address indexed aggregator, uint256 probBps, uint256 bond)",
  "event Combined(uint256 indexed roundId, uint256 crowdBps, uint256 aggregatorBps, uint256 finalBps)",
  "event Decided(uint256 indexed roundId, uint256 consensusBps, uint256 targetHbarBps, int256 traded, int256 entryPrice, uint256 settleAfter)",
  "event Settled(uint256 indexed roundId, bool up, int256 exitPrice, int256 pnl, uint256 coverFromBonds, uint256 carryToAgents)",
  "event Scored(uint256 indexed roundId, address indexed agent, uint256 probBps, uint256 brier, uint256 payout, uint256 reputation)",
  "event Voided(uint256 indexed roundId)",
  "event Claimed(address indexed agent, uint256 amount)",
]);

const hbar = (tinybars: bigint) => Number(tinybars) / 1e8;
const share = (bps: bigint) => Number(bps) / 10_000;
const usd = (feed: bigint) => Number(feed) / 1e8;
const lower = (address: string) => address.toLowerCase();

export type Seal = { agent: string; hash: Hex; bond: number; at: number; tx: Hex };
export type Reveal = { agent: string; p: number; at: number; tx: Hex };
export type Score = {
  agent: string;
  p: number;
  /** Brier score: 1 is perfect, always saying 50% scores 0.750. */
  score: number;
  /** HBAR credited for this round: the bond by score, plus the profit share, less the first loss. */
  payout: number;
  /** Track record after this round. */
  record: number;
};

export type RoundRecord = {
  n: number;
  /** Times are network seconds. */
  openedAt: number;
  commitEnd: number;
  revealEnd: number;
  seals: Seal[];
  reveals: Reveal[];
  /** Agents whose sealed bond went to the vault because they did not reveal. */
  forfeits: string[];
  /** The judge's own forecast and bond. */
  blend: { agent: string; p: number; bond: number; at: number; tx: Hex } | null;
  combined: { crowd: number; final: number } | null;
  decided: {
    target: number;
    /** HBAR bought (positive) or sold (negative) on SaucerSwap. */
    traded: number;
    entryPrice: number;
    settleAfter: number;
    at: number;
    tx: Hex;
  } | null;
  settled: {
    up: boolean;
    exitPrice: number;
    /** The vault against just holding, in HBAR. */
    pnl: number;
    /** First loss taken from the bonds, and the profit share paid to them, in HBAR. */
    cover: number;
    carry: number;
    at: number;
    tx: Hex;
  } | null;
  scores: Score[];
  voided: boolean;
};

export type Transfer = {
  kind: "deposit" | "withdraw" | "claim";
  account: string;
  hbar: number;
  shares: number;
  at: number;
};

export type History = {
  /** Rounds by number. */
  rounds: Map<number, RoundRecord>;
  transfers: Transfer[];
  /** Consensus timestamp of the last log read. */
  cursor: string | null;
};

export const emptyHistory = (): History => ({ rounds: new Map(), transfers: [], cursor: null });

type MirrorLog = {
  data: Hex;
  topics: [Hex, ...Hex[]];
  timestamp: string;
  transaction_hash: Hex;
};

function apply(history: History, log: MirrorLog) {
  let event;
  try {
    event = decodeEventLog({ abi: events, data: log.data, topics: log.topics });
  } catch {
    // An event this site has no use for (owner settings, missed schedules).
    return;
  }
  const at = Number(log.timestamp);
  const round = (n: bigint) => {
    const known = history.rounds.get(Number(n));
    if (known) return known;
    const fresh: RoundRecord = {
      n: Number(n),
      openedAt: at,
      commitEnd: 0,
      revealEnd: 0,
      seals: [],
      reveals: [],
      forfeits: [],
      blend: null,
      combined: null,
      decided: null,
      settled: null,
      scores: [],
      voided: false,
    };
    history.rounds.set(fresh.n, fresh);
    return fresh;
  };
  switch (event.eventName) {
    case "RoundOpened": {
      const r = round(event.args.roundId);
      r.openedAt = at;
      r.commitEnd = Number(event.args.commitEnd);
      r.revealEnd = Number(event.args.revealEnd);
      break;
    }
    case "Committed":
      round(event.args.roundId).seals.push({
        agent: lower(event.args.agent),
        hash: event.args.commitHash,
        bond: hbar(event.args.bond),
        at,
        tx: log.transaction_hash,
      });
      break;
    case "Revealed":
      round(event.args.roundId).reveals.push({
        agent: lower(event.args.agent),
        p: share(event.args.probBps),
        at,
        tx: log.transaction_hash,
      });
      break;
    case "Forfeited":
      round(event.args.roundId).forfeits.push(lower(event.args.agent));
      break;
    case "Blended":
      round(event.args.roundId).blend = {
        agent: lower(event.args.aggregator),
        p: share(event.args.probBps),
        bond: hbar(event.args.bond),
        at,
        tx: log.transaction_hash,
      };
      break;
    case "Combined":
      round(event.args.roundId).combined = {
        crowd: share(event.args.crowdBps),
        final: share(event.args.finalBps),
      };
      break;
    case "Decided":
      round(event.args.roundId).decided = {
        target: share(event.args.targetHbarBps),
        traded: hbar(event.args.traded),
        entryPrice: usd(event.args.entryPrice),
        settleAfter: Number(event.args.settleAfter),
        at,
        tx: log.transaction_hash,
      };
      break;
    case "Settled":
      round(event.args.roundId).settled = {
        up: event.args.up,
        exitPrice: usd(event.args.exitPrice),
        pnl: hbar(event.args.pnl),
        cover: hbar(event.args.coverFromBonds),
        carry: hbar(event.args.carryToAgents),
        at,
        tx: log.transaction_hash,
      };
      break;
    case "Scored":
      round(event.args.roundId).scores.push({
        agent: lower(event.args.agent),
        p: share(event.args.probBps),
        score: Number(event.args.brier) / 1e8,
        payout: hbar(event.args.payout),
        record: share(event.args.reputation),
      });
      break;
    case "Voided":
      round(event.args.roundId).voided = true;
      break;
    case "Deposited":
      history.transfers.push({
        kind: "deposit",
        account: lower(event.args.depositor),
        hbar: hbar(event.args.amount),
        shares: hbar(event.args.sharesMinted),
        at,
      });
      break;
    case "Withdrawn":
      history.transfers.push({
        kind: "withdraw",
        account: lower(event.args.depositor),
        hbar: hbar(event.args.amount),
        shares: hbar(event.args.sharesBurned),
        at,
      });
      break;
    case "Claimed":
      history.transfers.push({
        kind: "claim",
        account: lower(event.args.agent),
        hbar: hbar(event.args.amount),
        shares: 0,
        at,
      });
      break;
  }
}

async function pages<T>(first: string, pick: (body: Record<string, unknown>) => T[]) {
  const items: T[] = [];
  let path: string | null = first;
  while (path) {
    const res = await fetch(new URL(path, HEDERA.mirrorUrl));
    if (!res.ok) throw new Error(`The Hedera mirror node answered ${res.status}`);
    const body = (await res.json()) as Record<string, unknown> & { links?: { next?: string } };
    items.push(...pick(body));
    path = body.links?.next ?? null;
  }
  return items;
}

/** Adds the logs that came after `history.cursor`; the same object is returned, grown. */
export async function readLogs(history: History) {
  const since = history.cursor ? `&timestamp=gt:${history.cursor}` : "";
  const logs = await pages<MirrorLog>(
    `/api/v1/contracts/${HEDERA.contractId}/results/logs?order=asc&limit=100${since}`,
    (body) => body.logs as MirrorLog[],
  );
  for (const log of logs) apply(history, log);
  history.cursor = logs.at(-1)?.timestamp ?? history.cursor;
  return history;
}

/** What an agent wrote to the topic with its forecast. */
export type Reason = {
  text: string;
  model: string | null;
  /** A price quote it bought over x402 for this forecast. */
  paid: { txId: string; hbar: number; seller: string } | null;
  record: TopicRecord;
};

export type TopicRecord = { seq: number; timestamp: string };

export type RoundNotes = {
  /** By agent address, lowercase. */
  forecasts: Map<string, Reason>;
  judge: {
    text: string;
    model: string | null;
    discount: string[];
    record: TopicRecord;
  } | null;
  decision: TopicRecord | null;
  outcome: TopicRecord | null;
};

export type Topic = { rounds: Map<number, RoundNotes>; count: number };

export const emptyTopic = (): Topic => ({ rounds: new Map(), count: 0 });

type TopicMessage = { message: string; sequence_number: number; consensus_timestamp: string };

const decode = (base64: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)));

function note(topic: Topic, message: TopicMessage) {
  let e: Record<string, unknown>;
  try {
    e = JSON.parse(decode(message.message)) as Record<string, unknown>;
  } catch {
    return;
  }
  if (e.contract !== HEDERA.contractId || typeof e.round !== "number") return;
  const record = { seq: message.sequence_number, timestamp: message.consensus_timestamp };
  const notes =
    topic.rounds.get(e.round) ??
    ({ forecasts: new Map(), judge: null, decision: null, outcome: null } satisfies RoundNotes);
  topic.rounds.set(e.round, notes);
  const model = typeof e.model === "string" ? e.model : null;
  if (e.kind === "forecast" && typeof e.address === "string") {
    const paid = e.paid as { txId?: string; amountHbar?: number; seller?: string } | undefined;
    notes.forecasts.set(lower(e.address), {
      text: typeof e.rationale === "string" ? e.rationale : "",
      model,
      paid: paid?.txId
        ? { txId: paid.txId, hbar: Number(paid.amountHbar), seller: String(paid.seller) }
        : null,
      record,
    });
  }
  if (e.kind === "blend") {
    notes.judge = {
      text: typeof e.reason === "string" ? e.reason : "",
      model,
      discount: Array.isArray(e.discount) ? e.discount.map(String) : [],
      record,
    };
  }
  if (e.kind === "decision") notes.decision = record;
  if (e.kind === "outcome") notes.outcome = record;
}

/** Adds the topic's records after the last one read; the same object is returned, grown. */
export async function readTopic(topic: Topic) {
  const messages = await pages<TopicMessage>(
    `/api/v1/topics/${HEDERA.topicId}/messages?order=asc&limit=100&sequencenumber=gte:${topic.count + 1}`,
    (body) => body.messages as TopicMessage[],
  );
  for (const message of messages) note(topic, message);
  topic.count = messages.at(-1)?.sequence_number ?? topic.count;
  return topic;
}

/** HashScan's page for an x402 payment named as `0.0.1@seconds.nanos`. */
export function paymentLink(txId: string) {
  const match = /^(\d+\.\d+\.\d+)@(\d+)\.(\d+)$/.exec(txId);
  return match ? `${HEDERA.explorer}/transaction/${match[1]}-${match[2]}-${match[3]}` : null;
}

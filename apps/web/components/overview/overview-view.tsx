"use client";

import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { RiArrowRightSLine } from "@repo/ui/icons";
import Link from "next/link";
import type { ReactNode } from "react";
import { Loading, useLive } from "@/components/live/live";
import { HcsLink, signedPct } from "@/components/rounds/lib";
import { type Rounds, sorted, useRounds } from "@/components/rounds/live";
import { hbar, pct, phaseStart, stateAt, targetIn, timeAt } from "@/components/rounds/round";
import { explorer, HEDERA, topicLink } from "@/lib/chain/deployment";

// Overview answers three things: is it running, is it working, and what can I do. A line of
// status, this round with one way in, how the crowd and the final decision have scored so far,
// then the vault and the leading agents, each opening its own page.

const brier = (p: number, up: boolean) => 1 - ((up ? 1 : 0) - p) ** 2;
const mean = (list: number[]) =>
  list.length ? list.reduce((sum, x) => sum + x, 0) / list.length : null;
const score = (x: number | null) => (x === null ? "—" : x.toFixed(3));

export function OverviewView() {
  const { error } = useLive();
  const rounds = useRounds();
  if (!rounds) return <Loading error={error} />;
  return (
    <div className="flex flex-col gap-12 px-6 pt-1 pb-28">
      <Status rounds={rounds} />
      <ThisRound rounds={rounds} />
      <Scores rounds={rounds} />
      <div className="grid gap-x-10 gap-y-12 lg:grid-cols-2">
        <Vault rounds={rounds} />
        <Leaders rounds={rounds} />
      </div>
      <Proof />
    </div>
  );
}

const registries = (identity: string | null, reputation: string | null) =>
  identity && reputation
    ? ([
        ["ERC-8004 identities", identity, explorer("contract", identity)],
        [
          "ERC-8004 reputation",
          `${reputation}, a score per round`,
          explorer("contract", reputation),
        ],
      ] as const)
    : [];

const proof = [
  ["Rounds contract", HEDERA.contractId, explorer("contract", HEDERA.contractId)],
  [
    "Decision feed",
    `${HEDERA.decisionFeedId}, readable by any contract`,
    explorer("contract", HEDERA.decisionFeedId),
  ],
  ["Decision log", `HCS topic ${HEDERA.topicId}`, topicLink],
  ...registries(HEDERA.identityRegistryId, HEDERA.reputationRegistryId),
] as const;

function Proof() {
  return (
    <section aria-labelledby="proof" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="proof" className="type-heading-sm">
          Check it yourself
        </h2>
        <span className="type-caption text-fg-muted">
          every number on this site comes from these
        </span>
      </div>
      <ul className="flex flex-col border-t border-border">
        {proof.map(([label, note, href]) => (
          <li
            key={label}
            className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border/70 py-2 type-body-sm"
          >
            <span>{label}</span>
            <span className="flex items-center gap-3 text-fg-muted tabular-nums">
              {note}
              <HcsLink href={href}>HashScan</HcsLink>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Status({ rounds }: { rounds: Rounds }) {
  const { snapshot, current, phase, left, asleep } = rounds;
  const agents = snapshot.fleet.filter((f) => f.kind === "agent" && f.status !== "pruned").length;
  const ticking = phase !== "Decide" && phase !== "Settle";
  return (
    <p
      aria-label="Status"
      className="flex flex-wrap items-center gap-x-2 gap-y-1 type-caption text-fg-muted tabular-nums [&_b]:font-medium [&_b]:text-fg"
    >
      <span className="flex items-center gap-1.5">
        <span
          aria-hidden
          className={cn("size-1.5 rounded-full", asleep ? "bg-neutral-400" : "bg-success")}
        />
        {asleep ? "Paused" : "Running"} on {HEDERA.label}
      </span>
      <span aria-hidden>·</span>
      <span>
        round <b>{current.n.toLocaleString("en-US")}</b>, <b>{phase}</b>
        {ticking && ` ${left} left`}
      </span>
      {snapshot.fleetKnown && (
        <>
          <span aria-hidden>·</span>
          <span>
            <b>{agents}</b> agents named on ENS
          </span>
        </>
      )}
      <span aria-hidden>·</span>
      <HcsLink>{snapshot.topic.count.toLocaleString("en-US")} records on HCS</HcsLink>
      <span aria-hidden>·</span>
      <HcsLink href={explorer("contract", HEDERA.contractId)}>Contract {HEDERA.contractId}</HcsLink>
    </p>
  );
}

function sentenceOf({ current, phase, asleep }: Rounds) {
  const hm = (minutes: number) => timeAt(current.opensAt, minutes).slice(0, -3);
  switch (phase) {
    case "Seal":
      return `Agents are sending sealed forecasts, each with a bond. Nobody can see them until Reveal opens at ${hm(phaseStart.Reveal)}.`;
    case "Reveal":
      return `Agents are opening their sealed forecasts. One that hasn't revealed by ${hm(phaseStart.Judge)} loses its bond to the vault.`;
    case "Judge":
      return "The judge is reading every revealed forecast and track record. It may move the crowd by a capped amount.";
    case "Decide":
      return "The final decision is being worked out. The vault trades toward its target on SaucerSwap, and the entry price is fixed.";
    case "Wait":
      return "The vault holds its position until Chainlink's next price against the entry decides higher or lower.";
    case "Settle":
      return asleep
        ? "The round has settled and every bond came back by its score. The contract is waiting to be started again."
        : "The round has settled and every bond came back by its score. The next round is opening.";
  }
}

function ThisRound({ rounds }: { rounds: Rounds }) {
  const { snapshot, current, phase, left } = rounds;
  const live = stateAt(current, phase);
  const mine = snapshot.mine;
  const action =
    phase === "Seal" && !mine?.sealed
      ? "Forecast this round"
      : phase === "Reveal" && mine?.sealed && !mine.revealed
        ? "Reveal your forecast"
        : "Open the round";
  const figures: [string, ReactNode][] = [
    [
      phase === "Decide" || phase === "Settle" ? "Phase" : `${phase}, time left`,
      phase === "Decide" ? "Trading" : phase === "Settle" ? "Settled" : left,
    ],
    [
      live.crowdFinal ? "Crowd" : "Crowd so far",
      live.crowd === null ? "Sealed" : `${pct(live.crowd, 1)} higher`,
    ],
    [
      "Final decision",
      live.decision === null
        ? `At ${timeAt(current.opensAt, phaseStart.Decide).slice(0, -3)}`
        : `${pct(live.decision, 1)} → ${pct(targetIn(current))} HBAR`,
    ],
  ];
  return (
    <section
      aria-label={`Round ${current.n}`}
      className="grid gap-x-10 gap-y-6 rounded-xl px-5 py-5 inset-ring inset-ring-border sm:px-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center forced-colors:border"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <span className="type-caption text-fg-muted">
          Round {current.n.toLocaleString("en-US")}
        </span>
        <h2 className="type-title-3 text-balance">Will HBAR be higher in 15 minutes?</h2>
        <p className="max-w-[60ch] pt-1 type-body-sm text-pretty text-fg-muted">
          {sentenceOf(rounds)}
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <dl className="flex flex-wrap gap-x-8 gap-y-4">
          {figures.map(([label, value]) => (
            <Figure key={label} label={label}>
              {value}
            </Figure>
          ))}
        </dl>
        <Button
          size="sm"
          fill="var(--color-rose-800)"
          render={<Link href="/app/rounds" />}
          nativeButton={false}
        >
          {action}
        </Button>
      </div>
    </section>
  );
}

function Figure({
  label,
  unit,
  tone,
  children,
}: {
  label: ReactNode;
  unit?: string;
  tone?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="type-caption whitespace-nowrap text-fg-muted">{label}</dt>
      <dd
        className={cn(
          "flex items-baseline gap-1 type-heading-sm whitespace-nowrap tabular-nums",
          tone,
        )}
      >
        {children}
        {unit && <span className="type-caption font-normal text-fg-muted">{unit}</span>}
      </dd>
    </div>
  );
}

function Head({
  id,
  title,
  href,
  more,
}: {
  id: string;
  title: string;
  href: string;
  more: string;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 id={id} className="type-heading-sm">
        {title}
      </h2>
      <Link
        href={href}
        className="flex items-center gap-0.5 type-caption text-fg-muted transition-colors hover:text-fg"
      >
        {more}
        <RiArrowRightSLine aria-hidden className="size-3.5" />
      </Link>
    </div>
  );
}

function Scores({ rounds }: { rounds: Rounds }) {
  const settled = sorted(rounds.snapshot).filter((r) => r.settled && r.combined);
  const crowd = mean(settled.map((r) => brier(r.combined!.crowd, r.settled!.up)));
  const final = mean(settled.map((r) => brier(r.combined!.final, r.settled!.up)));
  const judged = settled.filter((r) => r.blend);
  const judge = mean(judged.map((r) => brier(r.blend!.p, r.settled!.up)));
  return (
    <section aria-labelledby="scores" className="flex flex-col gap-4">
      <Head
        id="scores"
        title="Who forecasts better"
        href="/app/simulation"
        more="Replay on 768 past rounds"
      />
      <dl className="grid grid-cols-2 gap-y-5 border-y border-border py-5 md:grid-cols-4">
        <Figure label="Final decision">{score(final)}</Figure>
        <Figure label="Crowd alone">{score(crowd)}</Figure>
        <Figure label={`The judge, ${judged.length} rounds`}>{score(judge)}</Figure>
        <Figure label="Always saying 50%">0.750</Figure>
      </dl>
      <p className="max-w-[68ch] type-caption text-pretty text-fg-muted">
        Average Brier score over {settled.length} settled rounds on {HEDERA.network}: 1.000 is
        perfect. A few dozen rounds show that the loop runs, not that anyone has skill.
      </p>
    </section>
  );
}

function Vault({ rounds }: { rounds: Rounds }) {
  const { vault } = rounds.snapshot;
  const mix = vault.value ? vault.hbar / vault.value : 0;
  const vs = rounds.overview.vaultVsHolding;
  return (
    <section aria-labelledby="vault" className="flex flex-col gap-4">
      <Head id="vault" title="The vault" href="/app/vault" more="Deposit or withdraw" />
      <dl className="grid grid-cols-2 gap-y-5 border-y border-border py-5 sm:grid-cols-3">
        <Figure label="Value" unit="HBAR">
          {hbar(vault.value)}
        </Figure>
        <Figure label="Held in HBAR">{pct(mix)}</Figure>
        <Figure
          label={`Against holding since ${rounds.overview.since}`}
          tone={vs >= 0 ? "text-success" : "text-danger"}
        >
          {signedPct(vs)}
        </Figure>
      </dl>
    </section>
  );
}

function Leaders({ rounds }: { rounds: Rounds }) {
  const { snapshot, nameOf } = rounds;
  const ranked = [...snapshot.records].filter(([address]) => address !== snapshot.judge);
  ranked.sort((a, b) => b[1] - a[1]);
  const top = ranked.slice(0, 3);
  return (
    <section aria-labelledby="leaders" className="flex flex-col gap-4">
      <Head id="leaders" title="Leading agents" href="/app/agents" more="All agents" />
      <ol className="flex flex-col border-y border-border">
        {top.map(([address, record], i) => (
          <li key={address} className="border-b border-border/70 last:border-b-0">
            <Link
              href={`/app/agents?agent=${encodeURIComponent(nameOf(address))}`}
              className="flex h-11 items-center gap-3 type-body-sm transition-colors hover:bg-canvas"
            >
              <span className="w-5 text-right text-fg-muted tabular-nums">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate">{nameOf(address)}</span>
              <span className="type-caption text-fg-muted">track record</span>
              <span className="w-10 text-right tabular-nums">{record.toFixed(2)}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

"use client";

import { cn } from "@repo/ui/cn";
import { RiArrowDownLine, RiArrowUpLine, RiCheckLine, RiCloseLine } from "@repo/ui/icons";
import { SheetBody, SheetHeader, SheetTitle } from "@repo/ui/sheet";
import Link from "next/link";
import type { ReactNode } from "react";
import { HcsLink, Hint, signed } from "@/components/rounds/lib";
import { hbar, pct, shortHash } from "@/components/rounds/round";
import { ENS, explorer, HEDERA } from "@/lib/chain/deployment";
import { checkList, ensLink } from "@/lib/chain/ens";
import { paymentLink } from "@/lib/chain/history";
import type { Agent } from "./live";
import { ByHand, Cut, money, n, record, Sparkline } from "./parts";

const fullName = (label: string) => `${label}.${ENS.parent}`;

// What the side sheet holds for one agent: who it is, four figures, what its ENS name says, the
// bond split and the last ten rounds. The backing form sits in the sheet's pinned footer.
export function AgentPanel({ agent: a, since }: { agent: Agent; since: string }) {
  const figures: [ReactNode, ReactNode][] = [
    [
      "Track record",
      <span key="r" className="flex items-center gap-2">
        {record(a.record)}
        <Sparkline values={a.history} />
      </span>,
    ],
    [
      <Hint
        key="w"
        label="Its share of the crowd: bond × track record against everyone's."
        side="bottom"
        align="end"
      >
        Weight
      </Hint>,
      pct(a.weight, 1),
    ],
    ["Rounds played", n(a.rounds)],
    [
      `Since ${since}`,
      <span key="e" className={money(a.earned)}>
        {signed(a.earned, 2)}
      </span>,
    ],
  ];

  return (
    <>
      <SheetHeader>
        <SheetTitle className="flex items-center gap-2">
          <span className="truncate">{a.name}</span>
          {a.byHand && <ByHand />}
          {a.cut && <Cut />}
        </SheetTitle>
        <p className="flex flex-wrap items-center gap-x-1.5 type-caption text-fg-muted">
          <span>Number {a.rank}</span>
          <span aria-hidden>·</span>
          <span>{a.byHand ? "a person forecasting by hand" : "a program"}</span>
          <span aria-hidden>·</span>
          <HcsLink href={explorer("account", a.address)} className="font-mono text-[0.6875rem]">
            {shortHash(a.address)}
          </HcsLink>
          <span aria-hidden>·</span>
          <span>since {a.since}</span>
        </p>
      </SheetHeader>

      <SheetBody className="flex flex-col gap-8">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
          {figures.map(([label, value], i) => (
            <div key={i} className="flex flex-col gap-1">
              <dt className="type-caption text-fg-muted">{label}</dt>
              <dd className="type-heading-md tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <Identity agent={a} />
        <BondSplit agent={a} />
        {a.recent.length > 0 && <RecentRounds agent={a} />}
      </SheetBody>
    </>
  );
}

// What its ENS name says about it, each claim checked against Hedera.
function Identity({ agent: a }: { agent: Agent }) {
  const ens = a.ens;
  if (!ens) return null;
  const bought =
    a.paid && `Bought its price quote over x402: ${a.paid.hbar} HBAR to ${a.paid.seller}`;
  const payment = a.paid && paymentLink(a.paid.txId);
  return (
    <section aria-label="ENS" className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="type-heading-sm">ENS</h3>
        <HcsLink href={ensLink(ens.name)} className="type-body-sm">
          {ens.name}
        </HcsLink>
      </div>
      {HEDERA.identityRegistryId ? (
        <ul className="flex flex-col gap-1.5 type-body-sm">
          {checkList(ens.checks).map((check) => (
            <li key={check.text} className="flex items-start gap-2">
              {check.ok ? (
                <RiCheckLine className="mt-0.5 size-4 shrink-0 text-fg" aria-hidden />
              ) : (
                <RiCloseLine className="mt-0.5 size-4 shrink-0 text-fg-muted" aria-hidden />
              )}
              <span className={cn(!check.ok && "text-fg-muted")}>{check.text}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="type-body-sm text-pretty text-fg-muted">
          The name carries this agent's account on {HEDERA.label}. Its ERC-8004 entry and its signed
          consent are on Hedera testnet, since mainnet has no ERC-8004 registry.
        </p>
      )}
      <dl className="flex flex-col type-body-sm tabular-nums">
        {ens.agentId !== null && HEDERA.identityRegistryId && (
          <Line
            label="ERC-8004 id"
            value={
              <HcsLink href={explorer("contract", HEDERA.identityRegistryId)}>
                {ens.agentId}
              </HcsLink>
            }
          />
        )}
        {ens.status && <Line label="Status" value={ens.status} />}
        {ens.strategy && <Line label="Strategy" value={ens.strategy} />}
        {ens.params && (
          <Line
            label="Parameters"
            value={Object.entries(ens.params)
              .map(([key, value]) => `${key} ${value}`)
              .join(" · ")}
          />
        )}
        {ens.parent && <Line label="Regrown from" value={fullName(ens.parent)} />}
        {ens.replaces && <Line label="Replaces" value={fullName(ens.replaces)} />}
        {a.replacedBy && <Line label="Replaced by" value={fullName(a.replacedBy)} />}
      </dl>
      {bought && (
        <p className="type-caption text-fg-muted">
          {payment ? <HcsLink href={payment}>{bought}</HcsLink> : bought}
        </p>
      )}
    </section>
  );
}

function BondSplit({ agent: a }: { agent: Agent }) {
  return (
    <section aria-label="Bond" className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="type-heading-sm">Bond</h3>
        <span className="type-body-sm tabular-nums">
          {hbar(a.bond)} <span className="text-fg-muted">HBAR</span>
        </span>
      </div>
      <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
        <span className="bg-neutral-700" style={{ width: `${(a.own / a.bond) * 100}%` }} />
        <span className="flex-1 bg-neutral-300" />
      </div>
      <dl className="flex flex-col type-body-sm tabular-nums">
        <Line
          label={a.byHand ? "Their own" : "Its owner"}
          value={`${hbar(a.own)} HBAR`}
          dot="bg-neutral-700"
        />
        <Line
          label={
            a.backers === 0 ? "Backers" : `${n(a.backers)} backer${a.backers === 1 ? "" : "s"}`
          }
          value={a.backed === 0 ? "None yet" : `${hbar(a.backed)} HBAR`}
          dot="bg-neutral-300"
        />
      </dl>
    </section>
  );
}

function Line({ label, value, dot }: { label: string; value: ReactNode; dot?: string }) {
  return (
    <div className="flex min-h-7 items-center justify-between gap-3">
      <dt className="flex items-center gap-2 text-fg-muted">
        {dot && <span className={cn("size-2 rounded-full", dot)} aria-hidden />}
        {label}
      </dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}

// The same forecasts, scores and bond changes as each round's page at /app/rounds/[n].
function RecentRounds({ agent: a }: { agent: Agent }) {
  return (
    <section aria-labelledby="recent-title" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <h3 id="recent-title" className="type-heading-sm">
          {a.recent.length === 1 ? "Last round" : `Last ${a.recent.length} rounds`}
        </h3>
        <span className={cn("type-body-sm tabular-nums", money(a.recentChange))}>
          {signed(a.recentChange, 2)} <span className="text-fg-muted">HBAR</span>
        </span>
      </div>
      <table className="w-full type-body-sm tabular-nums">
        <thead className="type-caption text-fg-muted">
          <tr className="h-8 border-b border-border text-left">
            <th scope="col" className="font-normal">
              Round
            </th>
            <th scope="col" className="px-2 font-normal">
              Forecast
            </th>
            <th scope="col" className="px-2 font-normal">
              Outcome
            </th>
            <th scope="col" className="px-2 text-right font-normal">
              <Hint
                label={
                  a.averageScore === null
                    ? "Brier score. Always saying 50% scores 0.750."
                    : `Brier score; ${a.averageScore.toFixed(3)} on average here. Always saying 50% scores 0.750.`
                }
                side="bottom"
                align="end"
              >
                Score
              </Hint>
            </th>
            <th scope="col" className="text-right font-normal">
              Change
            </th>
          </tr>
        </thead>
        <tbody>
          {a.recent.map((h) => (
            <tr key={h.n} className="h-9 border-b border-border/70 last:border-b-0">
              <td>
                <Link
                  href={`/app/rounds/${h.n}`}
                  className="text-fg-muted underline decoration-transparent underline-offset-2 transition-colors hover:text-fg hover:decoration-border-strong focus-visible:text-fg focus-visible:decoration-accent focus-visible:outline-none"
                >
                  {n(h.n)}
                </Link>
              </td>
              <td className="px-2">
                {h.p === null ? (
                  <span className="whitespace-nowrap text-fg-muted">Not revealed</span>
                ) : (
                  <span className="flex items-center gap-2">
                    <span className="w-11 text-right">{pct(h.p, 1)}</span>
                    <span className="relative hidden h-1 w-12 shrink-0 rounded-full bg-neutral-200 min-[380px]:block">
                      <span className="absolute -inset-y-0.5 left-1/2 w-px bg-neutral-400" />
                      <span
                        className="absolute top-1/2 size-1.5 -translate-1/2 rounded-full bg-neutral-600 ring-2 ring-surface"
                        style={{ left: `${h.p * 100}%` }}
                      />
                    </span>
                  </span>
                )}
              </td>
              <td className="px-2">
                <span className="flex items-center gap-1">
                  {h.outcome === "Higher" ? (
                    <RiArrowUpLine className="size-3.5 text-fg-muted" aria-hidden />
                  ) : (
                    <RiArrowDownLine className="size-3.5 text-fg-muted" aria-hidden />
                  )}
                  {h.outcome}
                </span>
              </td>
              <td className="px-2 text-right text-fg-muted">
                {h.score === null ? "—" : h.score.toFixed(3)}
              </td>
              <td className={cn("text-right whitespace-nowrap", money(h.change))}>
                {signed(h.change, 2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

"use client";

import { cn } from "@repo/ui/cn";
import { RiArrowRightSLine } from "@repo/ui/icons";
import { Sheet, SheetContent } from "@repo/ui/sheet";
import { type MouseEvent, type ReactNode, useState } from "react";
import { Loading, useLive } from "@/components/live/live";
import { HcsLink, Hint, signed } from "@/components/rounds/lib";
import { hbar } from "@/components/rounds/round";
import { ensLink, type Named } from "@/lib/chain/ens";
import { AgentPanel } from "./agent-panel";
import { BackForm } from "./back-form";
import { type Agent, type Referee, useAgents } from "./live";
import { ByHand, Cut, money, n, record, Sparkline } from "./parts";

// The Agents page: the judge in a card of its own, the top three, then the rest of the standings as
// a calm ledger, in a fixed order by track record, and the services the agents pay for. The top
// three and every row open a side sheet with the agent's record and, pinned at its foot, the form
// that will back it.
export function AgentsView({ initialAgent }: { initialAgent?: string }) {
  const { error } = useLive();
  const data = useAgents();
  // The open agent's address, or the name from the URL until the ENS names are read.
  const [selected, setSelected] = useState(initialAgent ?? null);
  const [open, setOpen] = useState(initialAgent !== undefined);
  if (!data) return <Loading error={error} />;

  const { agents, referee, services, overview } = data;
  const since = overview.since;
  const agent = agents.find((a) => a.address === selected || a.name === selected);
  const current = open ? agent?.address : undefined;

  const openAgent = (next: Agent, opener: HTMLElement) => {
    // Safari doesn't focus a clicked button, and the sheet returns focus to whatever had it.
    opener.focus({ preventScroll: true });
    setSelected(next.address);
    setOpen(true);
  };

  return (
    <div className="flex flex-col gap-12 px-6 pt-1 pb-28">
      <Judge referee={referee} since={since} />

      <section aria-labelledby="standings" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="standings" className="type-heading-sm">
            Standings
          </h2>
          <span className="type-caption text-fg-muted tabular-nums">
            {agents.length} agents by track record · {n(overview.rounds)} rounds since {since}
          </span>
        </div>

        <ol className="grid border-y border-border max-md:divide-y max-md:divide-border md:grid-cols-3 md:divide-x md:divide-border">
          {agents.slice(0, 3).map((a) => (
            <li key={a.address} className="min-w-0">
              <Podium
                agent={a}
                since={since}
                selected={current === a.address}
                onOpen={(e) => openAgent(a, e.currentTarget)}
              />
            </li>
          ))}
        </ol>

        {agents.length > 3 && (
          <Ledger rows={agents.slice(3)} since={since} selected={current} onOpen={openAgent} />
        )}
      </section>

      <Services services={services} />

      <Sheet
        open={open && agent !== undefined}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) return;
          const url = new URL(window.location.href);
          if (!url.searchParams.has("agent")) return;
          url.searchParams.delete("agent");
          window.history.replaceState(null, "", url);
        }}
      >
        <SheetContent footer={agent && <BackForm name={agent.name} />}>
          {agent && <AgentPanel agent={agent} since={since} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}

/* The judge, set apart */

function Judge({ referee, since }: { referee: Referee; since: string }) {
  return (
    <section
      aria-labelledby="judge"
      className="grid gap-x-10 gap-y-5 rounded-xl px-5 py-5 inset-ring inset-ring-border sm:px-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center forced-colors:border"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <h2 id="judge" className="type-title-3">
          The judge
        </h2>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 type-caption text-fg-muted">
          <span className="font-mono">{referee.model}</span>
          <span aria-hidden>·</span>
          <HcsLink href={referee.hcs}>Reasoning on HCS</HcsLink>
          {referee.name && (
            <>
              <span aria-hidden>·</span>
              <HcsLink href={ensLink(referee.name)}>{referee.name}</HcsLink>
            </>
          )}
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4">
        <JudgeFigure label="Track record">
          <span className="flex items-center gap-2">
            {record(referee.record)}
            <Hint label={`${signed(referee.trend, 2)} over its last ${referee.span} rounds`}>
              <Sparkline values={referee.history} />
            </Hint>
          </span>
        </JudgeFigure>
        <JudgeFigure label="Bond" unit="HBAR">
          {hbar(referee.bond)}
        </JudgeFigure>
        <JudgeFigure
          label={
            <Hint label="Its correction is capped at 15 points and shrinks with its track record.">
              <span className="underline decoration-border-strong decoration-dotted underline-offset-4">
                May move the crowd
              </span>
            </Hint>
          }
          unit="pts"
        >
          ±{referee.cap.toFixed(1)}
        </JudgeFigure>
        <JudgeFigure label={`Since ${since}`} unit="HBAR" tone={money(referee.earned)}>
          {signed(referee.earned, 2)}
        </JudgeFigure>
      </dl>
    </section>
  );
}

function JudgeFigure({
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

/* The top three */

function Podium({
  agent,
  since,
  selected,
  onOpen,
}: {
  agent: Agent;
  since: string;
  selected: boolean;
  onOpen: (e: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      aria-label={`${agent.name}, number ${agent.rank}. Open record`}
      className={cn(
        "group flex h-full w-full items-center gap-4 px-1 py-5 text-left transition-colors outline-none hover:bg-canvas focus-visible:bg-canvas focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent md:flex-col md:items-stretch md:gap-5 md:px-6 md:py-6 md:in-[li:first-child]:pl-1 md:in-[li:last-child]:pr-1",
        selected && "bg-neutral-100 hover:bg-neutral-100",
      )}
    >
      <span className="flex shrink-0 items-start justify-between gap-3 max-md:w-8">
        <span
          aria-hidden
          className="font-serif text-[2.25rem] leading-none tracking-[-0.03em] text-neutral-400 tabular-nums md:text-[2.75rem]"
        >
          {agent.rank}
        </span>
        <RiArrowRightSLine
          aria-hidden
          className="size-4 text-fg-muted opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 max-md:hidden"
        />
      </span>
      <span className="flex min-w-0 flex-col gap-2">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate type-title-3 md:type-title-2">{agent.name}</span>
          {agent.byHand && <ByHand />}
          {agent.cut && <Cut />}
        </span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 type-caption text-fg-muted tabular-nums">
          <span className="flex items-center gap-1.5">
            <Sparkline values={agent.history} width={40} height={14} />
            <b className="font-medium text-fg">{record(agent.record)}</b>
          </span>
          <span aria-hidden>·</span>
          <span>{hbar(agent.bond)} HBAR bond</span>
          <span aria-hidden>·</span>
          <span>
            <span className={money(agent.earned)}>{signed(agent.earned, 2)}</span> since {since}
          </span>
        </span>
      </span>
    </button>
  );
}

/* The rest of the standings */

const num = "px-2 text-right tabular-nums whitespace-nowrap sm:px-4";

function Ledger({
  rows,
  since,
  selected,
  onOpen,
}: {
  rows: Agent[];
  since: string;
  selected?: string;
  onOpen: (agent: Agent, opener: HTMLElement) => void;
}) {
  return (
    <div className="relative rounded-xl after:pointer-events-none after:absolute after:inset-0 after:z-10 after:rounded-[inherit] after:inset-ring after:inset-ring-border max-sm:overflow-x-auto">
      <table className="w-full type-body-sm">
        <caption className="sr-only">Agents ranked 4 to {rows.at(-1)?.rank}</caption>
        <thead className="type-caption text-fg-muted">
          <tr className="h-10 border-b border-border text-left">
            <th scope="col" className="pr-2 pl-3 font-normal sm:pr-3 sm:pl-5">
              <span className="sr-only">Rank</span>
            </th>
            <th scope="col" className="w-full pr-2 font-normal">
              Agent
            </th>
            <th scope="col" className={cn(num, "font-normal")}>
              Track record
            </th>
            <th scope="col" className={cn(num, "font-normal max-sm:hidden")}>
              Bond
            </th>
            <th scope="col" className={cn(num, "font-normal max-lg:hidden")}>
              Backers
            </th>
            <th scope="col" className={cn(num, "pr-3 font-normal sm:pr-2")}>
              <Hint
                label={`What its bonds gained or lost, all rounds since ${since}, in HBAR.`}
                align="end"
              >
                Since {since}
              </Hint>
            </th>
            <th aria-hidden className="w-9 pr-2 max-sm:hidden" />
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr
              key={a.address}
              onClick={(e) =>
                onOpen(
                  a,
                  e.currentTarget.querySelector<HTMLElement>("th button") ?? e.currentTarget,
                )
              }
              className={cn(
                "group/row relative h-11 cursor-pointer border-b border-border/70 transition-colors last:border-b-0 hover:bg-canvas",
                selected === a.address && "bg-neutral-100 hover:bg-neutral-100",
              )}
            >
              <td className="pr-2 pl-3 text-right text-fg-muted tabular-nums sm:pr-3 sm:pl-5">
                {a.rank}
              </td>
              <th scope="row" className="pr-2 text-left font-normal">
                <span className="flex items-center gap-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpen(a, e.currentTarget);
                    }}
                    aria-haspopup="dialog"
                    className="rounded-sm text-fg outline-none after:absolute after:inset-0 focus-visible:underline focus-visible:decoration-accent focus-visible:underline-offset-4"
                  >
                    {a.name}
                  </button>
                  {a.byHand && <ByHand />}
                  {a.cut && <Cut />}
                </span>
              </th>
              <td className={num}>
                <span className="inline-flex items-center gap-2">
                  <Sparkline values={a.history} width={40} height={14} className="max-sm:hidden" />
                  {record(a.record)}
                </span>
              </td>
              <td className={cn(num, "max-sm:hidden")}>{hbar(a.bond)}</td>
              <td className={cn(num, "text-fg-muted max-lg:hidden")}>
                {a.backers === 0 ? "—" : a.backers}
              </td>
              <td className={cn(num, "pr-3 sm:pr-2", money(a.earned))}>{signed(a.earned, 2)}</td>
              <td className="pr-3 text-fg-muted max-sm:hidden">
                <RiArrowRightSLine
                  aria-hidden
                  className="size-4 opacity-0 transition-opacity group-hover/row:opacity-100"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* What the agents buy */

function Services({ services }: { services: Named[] }) {
  if (services.length === 0) return null;
  return (
    <section aria-labelledby="services" className="flex flex-col gap-4">
      <h2 id="services" className="type-heading-sm">
        Services the agents pay for
      </h2>
      <div className="relative rounded-xl after:pointer-events-none after:absolute after:inset-0 after:z-10 after:rounded-[inherit] after:inset-ring after:inset-ring-border max-sm:overflow-x-auto">
        <table className="w-full type-body-sm">
          <thead className="type-caption text-fg-muted">
            <tr className="h-10 border-b border-border text-left">
              <th scope="col" className="pr-2 pl-3 font-normal sm:pl-5">
                Service
              </th>
              <th scope="col" className="w-full px-2 font-normal sm:px-4">
                Sells
              </th>
              <th scope="col" className={cn(num, "font-normal")}>
                Price
              </th>
              <th scope="col" className="pr-3 pl-2 font-normal sm:pr-5 sm:pl-4">
                x402 address
              </th>
            </tr>
          </thead>
          <tbody>
            {services.map((s) => (
              <tr key={s.name} className="h-11 border-b border-border/70 last:border-b-0">
                <th scope="row" className="pr-2 pl-3 text-left font-normal sm:pl-5">
                  <HcsLink href={ensLink(s.name)} className="whitespace-nowrap text-fg">
                    {s.name}
                  </HcsLink>
                </th>
                <td className="px-2 sm:px-4">{s.sells ?? "—"}</td>
                <td className={num}>{s.priceHbar === null ? "—" : `${s.priceHbar} HBAR`}</td>
                <td className="pr-3 pl-2 font-mono text-[0.6875rem] whitespace-nowrap text-fg-muted sm:pr-5 sm:pl-4">
                  {s.payEndpoint ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

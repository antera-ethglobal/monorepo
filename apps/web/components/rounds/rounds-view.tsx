"use client";

import { cn } from "@repo/ui/cn";
import { RiArrowDownLine, RiArrowUpLine, RiCheckLine, RiLockLine } from "@repo/ui/icons";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  forecasters,
  hbar,
  judge,
  overview,
  type Phase,
  phaseStart,
  phases,
  pct,
  round,
  roundLength,
  settled,
  target,
} from "./mock";
import { PriceChart } from "./price-chart";
import {
  after,
  HcsLink,
  Hint,
  hashOf,
  judgeCap,
  liveRound,
  pastCalls,
  phaseEnd,
  priceAt,
  projected,
  revealTime,
  sealedAt,
  signed,
  signedPct,
  statusOf,
  timeOf,
  usd,
  weightOf,
} from "./lib";

const hm = (minutes: number) => timeOf(minutes).slice(0, -3);
const n = (x: number) => x.toLocaleString("en-US");
const tenths = (x: number) =>
  x.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export type RoundProps = {
  /** The live round's current phase. */
  phase: Phase;
  /** Minutes since the round opened, ticking inside the phase. */
  now: number;
  /** Time left in the current phase as m:ss; meaningless in Decide and Settle. */
  left: string;
};

// The Rounds page body: three totals for all rounds, four numbers for the live round, an agents
// table with one result column (the rest on hover), the judge and past rounds, beside a rail with
// the phases, the price and three rows on how the vault decided. Colour only for money and price
// against the entry.
export function RoundsView({ phase, now, left }: RoundProps) {
  return (
    <div className="flex flex-col gap-6 px-6 pt-1 pb-28">
      <AllRounds />
      <div className="grid items-start gap-x-10 gap-y-12 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="flex min-w-0 flex-col gap-12">
          <Summary phase={phase} now={now} left={left} />
          <Agents phase={phase} now={now} />
          <JudgeNotes phase={phase} />
          <Past phase={phase} />
        </div>
        <Rail phase={phase} now={now} left={left} />
      </div>
    </div>
  );
}

/* All rounds */

function AllRounds() {
  return (
    <p
      aria-label="All rounds so far"
      className="flex flex-wrap items-center gap-x-2 gap-y-1 type-caption text-fg-muted tabular-nums [&_b]:font-medium [&_b]:text-fg"
    >
      <span>
        <b>{n(overview.rounds)}</b> rounds settled
      </span>
      <span aria-hidden>·</span>
      <span>
        crowd right <b>{pct(overview.crowdRight)}</b>
      </span>
      <span aria-hidden>·</span>
      <span>
        vault <b className="text-success!">{signedPct(overview.vaultVsHolding)}</b> vs holding HBAR
      </span>
    </p>
  );
}

/* The round: question and four numbers */

type Fig = { label: string; value: ReactNode; unit?: string; tone?: string };

function figuresOf(phase: Phase, now: number, left: string): Fig[] {
  const live = liveRound(phase);
  const end = phaseEnd(phase);
  const missed = forecasters.filter((f) => statusOf(f, phase) === "missed");
  const current = live.exit ?? priceAt(now);
  const vs = live.entry === null ? 0 : current / live.entry - 1;
  const time: Fig =
    end !== null
      ? { label: `${phase}, time left`, value: left }
      : phase === "Decide"
        ? { label: "Decide", value: "Trading" }
        : { label: "Next round", value: n(round.n + 1) };
  const judgeAt: Fig = { label: "Judge reads at", value: "14:07" };

  switch (phase) {
    case "Seal":
      return [
        { label: "Forecasts sealed", value: forecasters.length },
        { label: "Bonded", value: n(forecasters.reduce((s, f) => s + f.bond, 0)), unit: "HBAR" },
        judgeAt,
        time,
      ];
    case "Reveal":
      return [
        { label: "Revealed", value: `${live.revealed.length} of ${forecasters.length}` },
        { label: "Crowd so far", value: pct(live.crowd!, 1), unit: "higher" },
        judgeAt,
        time,
      ];
    case "Judge":
      return [
        { label: "Crowd", value: pct(live.crowd!, 1), unit: "higher" },
        { label: "Judge", value: "Reading", tone: "text-fg-muted" },
        { label: "Not revealed", value: n(missed.reduce((s, f) => s + f.bond, 0)), unit: "HBAR" },
        time,
      ];
    case "Settle": {
      const results = settled().filter((r) => r.score !== null);
      const paid = results.reduce((sum, r) => sum + r.bond + r.change, 0);
      const vault = (target - 0.5) * vs;
      return [
        {
          label: "Outcome",
          value: (
            <span className="flex items-center gap-1">
              {vs >= 0 ? (
                <RiArrowUpLine className="size-6" />
              ) : (
                <RiArrowDownLine className="size-6" />
              )}
              {vs >= 0 ? "Higher" : "Lower"}
            </span>
          ),
        },
        {
          label: "Vault vs holding",
          value: signedPct(vault),
          tone: vault >= 0 ? "text-success" : "text-danger",
        },
        { label: "Bonds paid back", value: n(Math.round(paid)), unit: "HBAR" },
        time,
      ];
    }
    default:
      return [
        { label: "Final decision", value: pct(live.decision!, 1), unit: "higher" },
        { label: "Vault target", value: pct(target), unit: "HBAR" },
        phase === "Decide"
          ? { label: "Price vs entry", value: "0.00%", tone: "text-fg-muted" }
          : {
              label: "Price vs entry",
              value: signedPct(vs),
              tone: vs >= 0 ? "text-success" : "text-danger",
            },
        time,
      ];
  }
}

function Summary({ phase, now, left }: RoundProps) {
  return (
    <section aria-label={`Round ${n(round.n)}`} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <span className="type-caption text-fg-muted">Round {n(round.n)}</span>
        <h2 className="type-title-3 text-balance">Will HBAR be higher in 15 minutes?</h2>
      </div>
      <dl className="grid grid-cols-2 gap-y-5 md:grid-cols-4">
        {figuresOf(phase, now, left).map((f) => (
          <div key={f.label} className="flex min-w-0 flex-col gap-1.5">
            <dt className="type-caption text-fg-muted">{f.label}</dt>
            <dd
              className={cn(
                "flex items-baseline gap-1.5 type-heading-lg leading-none whitespace-nowrap tabular-nums",
                f.tone,
              )}
            >
              {f.value}
              {f.unit && <span className="type-body-sm text-fg-muted">{f.unit}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function SectionHead({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h3 className="type-heading-sm">{title}</h3>
      {children && <span className="type-caption text-fg-muted tabular-nums">{children}</span>}
    </div>
  );
}

/* Agents */

const num = "px-4 text-right tabular-nums whitespace-nowrap";

function Agents({ phase, now }: { phase: Phase; now: number }) {
  const live = liveRound(phase);
  const results = new Map(settled().map((s) => [s.name, s]));
  const projecting = after(phase, "Judge") && phase !== "Settle";
  const hasResult = projecting || phase === "Settle";
  // The outcome the round points to right now: the price against the entry once it is fixed,
  // the crowd's lean before that.
  const vs = live.entry === null ? 0 : priceAt(now) / live.entry - 1;
  const dir: 0 | 1 =
    vs !== 0 ? (vs > 0 ? 1 : 0) : (live.decision ?? live.crowd ?? 0.5) > 0.5 ? 1 : 0;
  const ifNow = projected(dir).agents;
  const pool = after(phase, "Judge") ? live.revealed : forecasters;
  const poolBond = pool.reduce((sum, f) => sum + f.bond, 0);
  const why =
    vs !== 0
      ? `the price is ${vs > 0 ? "above" : "below"} the entry now`
      : phase === "Judge"
        ? "the crowd leans that way; the entry is fixed at 14:09"
        : "the final decision leans that way";

  return (
    <section aria-label="Agents" className="flex flex-col gap-3">
      <SectionHead title="Agents">
        {phase === "Seal"
          ? `${forecasters.length} sealed`
          : `${live.revealed.length} of ${forecasters.length} revealed`}
      </SectionHead>
      {/* Scrolls sideways on narrow screens; row details are hover-only, so the clip costs nothing there. */}
      <div className="relative rounded-xl after:pointer-events-none after:absolute after:inset-0 after:z-10 after:rounded-[inherit] after:inset-ring after:inset-ring-border max-sm:overflow-x-auto">
        <table className="w-full type-body-sm">
          <thead className="type-caption text-fg-muted">
            <tr className="h-10 border-b border-border text-left">
              <th className="pl-5 font-normal">Agent</th>
              <th className={cn(num, "font-normal")}>Bond</th>
              <th className="px-4 font-normal">
                <Hint label="The agent's probability that HBAR ends higher.">Forecast</Hint>
              </th>
              {hasResult && (
                <th className={cn(num, "pr-5 font-normal")}>
                  {phase === "Settle" ? (
                    <Hint
                      label="bond × (score − round average); a bond not revealed goes to the vault."
                      align="end"
                    >
                      Bond change
                    </Hint>
                  ) : (
                    <Hint
                      label={`What each bond would gain or lose if HBAR ended ${dir ? "higher" : "lower"}, since ${why}.`}
                      align="end"
                    >
                      If it ends {dir ? "higher" : "lower"}
                    </Hint>
                  )}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {forecasters.map((f) => {
              const status = statusOf(f, phase);
              const result = results.get(f.name)!;
              const change = phase === "Settle" ? result.change : ifNow.get(f.name)!;
              return (
                <tr
                  key={f.name}
                  className="group/row h-11 border-b border-border/70 transition-colors hover:bg-canvas"
                >
                  <td className="relative pl-5">
                    <span className="flex items-center gap-2 whitespace-nowrap">
                      <span className={cn(status === "missed" && "text-fg-muted")}>{f.name}</span>
                      {f.byHand && (
                        <span className="rounded-full px-1.5 type-caption text-fg-muted inset-ring inset-ring-border">
                          by hand
                        </span>
                      )}
                    </span>
                    <RowDetails
                      lines={[
                        ["Track record", f.record.toFixed(2)],
                        ["Weight", weightOf(f, phase) ? pct(weightOf(f, phase), 1) : "—"],
                        ["Sealed", `${timeOf(sealedAt(f.name))} · ${hashOf(f.name)}`],
                        ...(status === "revealed" && phase !== "Seal"
                          ? [["Revealed", timeOf(revealTime(f.name))] as [string, string]]
                          : []),
                        ...(phase === "Settle"
                          ? ([
                              ["Score", result.score === null ? "—" : result.score.toFixed(3)],
                              ["Paid back", `${tenths(f.bond + result.change)} HBAR`],
                            ] as [string, string][])
                          : []),
                      ]}
                    />
                  </td>
                  <td className={cn(num, status === "missed" && "text-fg-muted")}>
                    {hbar(f.bond)}
                  </td>
                  <td className="px-4">
                    {status === "revealed" ? (
                      <Lean p={f.p!} />
                    ) : status === "sealed" ? (
                      <span className="flex items-center gap-1.5 text-fg-muted">
                        <RiLockLine className="size-3.5" aria-hidden />
                        Sealed
                      </span>
                    ) : (
                      <span className="text-fg-muted">Not revealed</span>
                    )}
                  </td>
                  {hasResult && (
                    <td className={cn(num, "pr-5", change >= 0 ? "text-success" : "text-danger")}>
                      {signed(change)}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr aria-hidden className="h-2">
              <td colSpan={hasResult ? 4 : 3} />
            </tr>
            <tr className="h-11 border-t border-border-strong bg-canvas">
              <th className="pl-5 text-left font-medium">
                <Hint label="Forecasts averaged, each weighted by bond × track record.">Crowd</Hint>
              </th>
              <td className={cn(num, "text-fg-muted")}>{hbar(poolBond)}</td>
              <td className="px-4">
                {live.crowd === null ? (
                  <span className="text-fg-muted">Hidden until 14:04</span>
                ) : (
                  <Lean p={live.crowd} note={live.crowdFinal ? undefined : "so far"} />
                )}
              </td>
              {hasResult && <td />}
            </tr>
            <tr className="h-12 border-t border-border bg-neutral-100 *:first:rounded-bl-xl *:last:rounded-br-xl">
              <th className="pl-5 text-left font-semibold">
                <Hint label="The crowd moved by the judge's correction. It sets the vault's target.">
                  Final decision
                </Hint>
              </th>
              <td />
              <td className="px-4">
                {live.decision !== null ? (
                  <Lean p={live.decision} strong />
                ) : (
                  <span className="text-fg-muted">At 14:09</span>
                )}
              </td>
              {hasResult && <td />}
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}

// Everything else about an agent, shown when its row is hovered.
function RowDetails({ lines }: { lines: [string, string][] }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none invisible absolute top-full left-4 z-30 mt-0.5 w-max rounded-md bg-neutral-800 px-3 py-2 text-white opacity-0 shadow-lg transition-[opacity,visibility] duration-150 group-hover/row:visible group-hover/row:opacity-100 group-hover/row:delay-300"
    >
      <span className="grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5 type-caption tabular-nums">
        {lines.map(([k, v]) => (
          <span key={k} className="contents">
            <span className="text-white/60">{k}</span>
            <span className={k === "Sealed" ? "font-mono text-[0.6875rem]" : undefined}>{v}</span>
          </span>
        ))}
      </span>
    </span>
  );
}

function Lean({ p, strong, note }: { p: number; strong?: boolean; note?: string }) {
  return (
    <span className="flex items-center gap-3 tabular-nums">
      <span className={cn("w-12 text-right", strong && "font-semibold")}>{pct(p, 1)}</span>
      <span className="relative hidden h-1 w-24 shrink-0 rounded-full bg-neutral-200 sm:block">
        <span className="absolute -inset-y-1 left-1/2 w-px bg-neutral-400" />
        <span
          className={cn(
            "absolute top-1/2 size-2 -translate-1/2 rounded-full ring-2 ring-surface",
            strong ? "bg-neutral-800" : "bg-neutral-600",
          )}
          style={{ left: `${p * 100}%` }}
        />
      </span>
      {note && <span className="type-caption text-fg-muted">{note}</span>}
    </span>
  );
}

/* The judge */

function JudgeNotes({ phase }: { phase: Phase }) {
  const live = liveRound(phase);
  return (
    <section aria-label="The judge" className="flex flex-col gap-3">
      <SectionHead
        title={
          <Hint
            label={`${judge.model} · ${hbar(judge.bond)} HBAR bond · track record ${judge.record.toFixed(2)} · may move the crowd ±${judgeCap.toFixed(1)} pts`}
            align="start"
          >
            <span className="underline decoration-border-strong decoration-dotted underline-offset-4">
              The judge
            </span>
          </Hint>
        }
      >
        <HcsLink>On HCS</HcsLink>
      </SectionHead>
      {live.correction !== null ? (
        <blockquote className="max-w-[68ch] border-l-2 border-border-strong pl-4 type-body-sm text-pretty text-fg">
          {judge.reasoning}
        </blockquote>
      ) : (
        <p className="type-body-sm text-fg-muted">
          {phase === "Judge" ? "Reading the forecasts now." : "Reads the forecasts at 14:07."}
        </p>
      )}
    </section>
  );
}

/* Past rounds */

function Past({ phase }: { phase: Phase }) {
  const move = round.exitPrice / round.entryPrice - 1;
  const rows = [
    ...(phase === "Settle"
      ? [
          {
            n: round.n,
            outcome: "Higher" as const,
            right: true as boolean | null,
            vault: (target - 0.5) * move,
          },
        ]
      : []),
    ...pastCalls,
  ].slice(0, 5);
  return (
    <section aria-label="Past rounds" className="flex flex-col gap-3">
      <SectionHead title="Past rounds" />
      <table className="w-full type-body-sm">
        <thead className="type-caption text-fg-muted">
          <tr className="h-8 border-b border-border text-left">
            <th className="pl-1 font-normal">Round</th>
            <th className="px-4 font-normal">Outcome</th>
            <th className="px-4 font-normal">Crowd</th>
            <th className={cn(num, "pr-1 font-normal")}>Vault vs holding</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.n}
              className="relative h-10 border-b border-border/70 tabular-nums transition-colors hover:bg-canvas"
            >
              <td className="pl-1">
                <Link
                  href={`/app/rounds/${r.n}`}
                  className="outline-none after:absolute after:inset-0 focus-visible:underline"
                >
                  {n(r.n)}
                </Link>
              </td>
              <td className="px-4">
                <span className="flex items-center gap-1">
                  {r.outcome === "Higher" ? (
                    <RiArrowUpLine className="size-3.5 text-fg-muted" />
                  ) : (
                    <RiArrowDownLine className="size-3.5 text-fg-muted" />
                  )}
                  {r.outcome}
                </span>
              </td>
              <td className="px-4 text-fg-muted">
                {r.right === null ? "Even" : r.right ? "Right" : "Wrong"}
              </td>
              <td className={cn(num, "pr-1", r.vault >= 0 ? "text-success" : "text-danger")}>
                {signedPct(r.vault)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/* The rail */

function Rail({ phase, now, left }: RoundProps) {
  return (
    <aside
      aria-label="This round at a glance"
      className="flex flex-col divide-y divide-border rounded-xl bg-surface inset-ring inset-ring-border xl:sticky xl:top-4"
    >
      <Phases phase={phase} left={left} />
      <Price phase={phase} now={now} />
      <Path phase={phase} />
    </aside>
  );
}

const steps: { phase: Phase; about: string }[] = [
  { phase: "Seal", about: "Agents send a hash of their forecast and an HBAR bond." },
  { phase: "Reveal", about: "Agents reveal; one that doesn't loses its bond to the vault." },
  { phase: "Judge", about: "An LLM judge moves the crowd by a capped amount." },
  { phase: "Decide", about: "The vault trades toward its target; the entry price is fixed." },
  { phase: "Wait", about: "The vault holds while Chainlink's price moves." },
  { phase: "Settle", about: "Price against entry decides; bonds come back by score." },
];

function Phases({ phase, left }: { phase: Phase; left: string }) {
  const i = phases.indexOf(phase);
  return (
    <ol className="flex flex-col p-5">
      {steps.map(({ phase: p, about }, k) => {
        const done = k < i || phase === "Settle";
        const current = k === i && phase !== "Settle";
        const start = phaseStart[p];
        const stop = phaseEnd(p);
        return (
          <li key={p} className="relative flex h-7 items-center gap-3">
            {k < steps.length - 1 && (
              <span
                className={cn(
                  "absolute top-1/2 left-[5px] h-7 w-px",
                  k < i ? "bg-neutral-400" : "bg-border",
                )}
              />
            )}
            <span
              className={cn(
                "relative flex size-[11px] shrink-0 items-center justify-center rounded-full",
                done
                  ? "bg-neutral-400 text-white"
                  : current
                    ? "bg-neutral-800 ring-4 ring-neutral-200"
                    : "bg-surface inset-ring inset-ring-border-strong",
              )}
            >
              {done && <RiCheckLine className="size-2.5" />}
            </span>
            <Hint label={about} align="start" className="min-w-0 flex-1">
              <span
                className={cn(
                  "flex w-full items-baseline justify-between gap-2 type-body-sm",
                  current ? "font-medium text-fg" : "text-fg-muted",
                )}
              >
                <span>{p}</span>
                <span className="type-caption tabular-nums">
                  {current ? (stop === null ? "now" : `${left} left`) : hm(start)}
                </span>
              </span>
            </Hint>
          </li>
        );
      })}
    </ol>
  );
}

function Price({ phase, now }: { phase: Phase; now: number }) {
  const live = liveRound(phase);
  const t = phase === "Settle" ? roundLength : now;
  const current = live.exit ?? priceAt(t);
  const vsEntry = live.entry === null ? null : current / live.entry - 1;
  return (
    <div className="flex flex-col gap-3 p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="type-heading-sm">HBAR/USD</h3>
        <span className="flex items-baseline gap-2 type-body-sm tabular-nums">
          {usd(current)}
          {vsEntry !== null && phase !== "Decide" && (
            <span className={cn("type-caption", vsEntry >= 0 ? "text-success" : "text-danger")}>
              {signedPct(vsEntry)}
            </span>
          )}
        </span>
      </div>
      <PriceChart phase={phase} now={t} height={72} />
    </div>
  );
}

function Path({ phase }: { phase: Phase }) {
  const live = liveRound(phase);
  const rows: [string, ReactNode, boolean][] = [
    [
      "Crowd",
      live.crowd === null ? "Sealed" : `${pct(live.crowd, 1)}${live.crowdFinal ? "" : " so far"}`,
      live.crowd !== null,
    ],
    [
      "Judge",
      live.correction !== null
        ? `${signed(live.correction)} pts`
        : phase === "Judge"
          ? "Reading"
          : "At 14:07",
      live.correction !== null,
    ],
    [
      "Final decision",
      live.decision !== null ? `${pct(live.decision, 1)} → ${pct(target)} HBAR` : "At 14:09",
      live.decision !== null,
    ],
  ];
  return (
    <div className="flex flex-col gap-2 p-5">
      <h3 className="type-heading-sm">How the vault decided</h3>
      <dl className="flex flex-col">
        {rows.map(([label, value, known]) => (
          <div key={label} className="flex h-8 items-baseline justify-between gap-3 pt-1.5">
            <dt className="type-body-sm text-fg-muted">{label}</dt>
            <dd
              className={cn(
                "type-body-sm tabular-nums",
                known ? "font-medium text-fg" : "text-fg-muted",
              )}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

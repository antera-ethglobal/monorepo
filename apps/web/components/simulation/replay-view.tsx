"use client";

import { cn } from "@repo/ui/cn";
import { useWidth } from "@/components/rounds/lib";
import report from "@/content/replay.json";

// The contract's rules replayed over past rounds: real Chainlink prints and exchange prices, no
// look-ahead. `content/replay.json` is a copy of `core/web/public/backtest.json`, which
// `node scripts/backtest.js` writes in `core/`.

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const dayOf = (sec: number) => day.format(new Date(sec * 1000));
const score = (x: number) => x.toFixed(3);

type Halves = { all: number; first: number; second: number };
const { scores, coinFlip } = report;
const agents = ["trend", "meanrev", "vol", "echo", "basis"] as const;
const lines: Record<(typeof agents)[number], string> = {
  trend: "stroke-neutral-400",
  meanrev: "stroke-rose-400",
  vol: "stroke-neutral-800",
  echo: "stroke-amber-600",
  basis: "stroke-rose-800",
};
const dots: Record<(typeof agents)[number], string> = {
  trend: "bg-neutral-400",
  meanrev: "bg-rose-400",
  vol: "bg-neutral-800",
  echo: "bg-amber-600",
  basis: "bg-rose-800",
};

export function ReplayView() {
  const edge = scores.final.all - coinFlip;
  const best = Math.max(...agents.map((name) => scores[name].all));
  const last = report.reputation.at(-1)!;
  const out = agents.filter((name) => last[name] < 0.2);
  const rows: [string, Halves][] = [
    ...agents.map((name): [string, Halves] => [name, scores[name]]),
    ["crowd", scores.crowd],
    ["final decision", scores.final],
  ];
  return (
    <div className="flex flex-col gap-12 px-6 pt-1 pb-28">
      <section className="flex max-w-3xl flex-col gap-3">
        <span className="type-caption text-fg-muted tabular-nums">
          {report.rounds} past rounds · {dayOf(report.from)} to {dayOf(report.to)}
        </span>
        <h2 className="type-title-2 text-balance">The same rules, replayed on real prices</h2>
        <p className="max-w-[62ch] type-body text-pretty text-fg-muted">
          Every round the contract could have run in that time, with the Chainlink prints and
          exchange prices it would have seen and nothing from the future. The final decision scored{" "}
          <b className="font-medium text-fg">{score(scores.final.all)}</b>
          {scores.final.all > best ? ", more than any single agent" : ""}, but only{" "}
          {score(Math.abs(edge))} {edge >= 0 ? "above" : "below"} always saying 50%. That is too
          little to call skill, and we don't.
        </p>
      </section>

      <dl className="grid grid-cols-2 gap-y-6 border-y border-border py-6 md:grid-cols-4">
        <Figure label="Final decision" value={scores.final} />
        <Figure label="Crowd alone" value={scores.crowd} />
        <Figure label="Judge stand-in" value={scores.judgeStandIn} />
        <div className="flex flex-col gap-1.5">
          <dt className="type-caption text-fg-muted">Always saying 50%</dt>
          <dd className="type-heading-lg leading-none tabular-nums">{score(coinFlip)}</dd>
          <dd className="type-caption text-fg-muted">the line to beat</dd>
        </div>
      </dl>

      <section aria-labelledby="paths" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <h3 id="paths" className="type-heading-sm">
            Track records over the replay
          </h3>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 type-caption text-fg-muted tabular-nums">
            {agents.map((name) => (
              <li key={name} className="flex items-center gap-1.5">
                <span aria-hidden className={cn("size-2 rounded-full", dots[name])} />
                {name} {score(scores[name].all)}
              </li>
            ))}
          </ul>
        </div>
        <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
          <Paths />
          <table className="w-full type-body-sm tabular-nums">
            <thead className="type-caption text-fg-muted">
              <tr className="h-9 border-b border-border text-left">
                <th className="font-normal">Score</th>
                <th className="text-right font-normal">First half</th>
                <th className="text-right font-normal">Second</th>
                <th className="text-right font-normal">All</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([name, halves]) => (
                <tr
                  key={name}
                  className={cn(
                    "h-9 border-b border-border/70",
                    name === "final decision" && "font-medium text-rose-800",
                  )}
                >
                  <td>{name}</td>
                  <td className="text-right">{score(halves.first)}</td>
                  <td className="text-right">{score(halves.second)}</td>
                  <td className="text-right">{score(halves.all)}</td>
                </tr>
              ))}
              <tr className="h-9 text-fg-muted">
                <td colSpan={3}>always 50%</td>
                <td className="text-right">{score(coinFlip)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="max-w-[68ch] type-caption text-pretty text-fg-muted">
          Every agent starts at 0.50, and one under 0.20 loses its seat.
          {out.length > 0 &&
            ` ${out.join(", ")} fell out; the rules, not a person, removed them.`}{" "}
          The edge is small and not yet conclusive: about one standard error over these rounds. It
          comes from the oracle printing late, only after a move of about half a percent, so the
          live price says something about its next print. The language-model judge is not replayed;
          a fixed rule takes its seat, capped at 15 points like the judge.
        </p>
      </section>
    </div>
  );
}

function Figure({ label, value }: { label: string; value: Halves }) {
  return (
    <div className="flex flex-col gap-1.5">
      <dt className="type-caption text-fg-muted">{label}</dt>
      <dd className="type-heading-lg leading-none tabular-nums">{score(value.all)}</dd>
      <dd className="type-caption text-fg-muted tabular-nums">
        {score(value.first)} first half · {score(value.second)} second
      </dd>
    </div>
  );
}

function Paths() {
  const [ref, width] = useWidth<HTMLDivElement>();
  const points = report.reputation;
  const height = 220;
  const all = points.flatMap((p) => agents.map((name) => p[name]));
  const top = Math.max(0.6, ...all) + 0.03;
  const bottom = Math.min(0.2, ...all) - 0.03;
  const x = (i: number) => (i / (points.length - 1)) * width;
  const y = (v: number) => ((top - v) / (top - bottom)) * height;
  const marks = [
    [0.5, "0.50, where everyone starts"],
    [0.2, "0.20, the seat is lost below"],
  ] as const;
  return (
    <div ref={ref}>
      {width > 0 && (
        <svg
          width={width}
          height={height + 18}
          className="block overflow-visible"
          role="img"
          aria-label="Each agent's track record over the replay"
        >
          {marks.map(([level, text]) => (
            <g key={level}>
              <line
                x1={0}
                x2={width}
                y1={y(level)}
                y2={y(level)}
                className="stroke-border-strong"
                strokeDasharray="2 3"
              />
              <text x={0} y={y(level) - 5} className="fill-fg-muted text-[10px] tabular-nums">
                {text}
              </text>
            </g>
          ))}
          {agents.map((name) => (
            <path
              key={name}
              d={points
                .map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[name]).toFixed(1)}`)
                .join("")}
              fill="none"
              className={lines[name]}
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
          ))}
          <text x={0} y={height + 13} className="fill-fg-muted text-[10px] tabular-nums">
            {dayOf(report.from)}
          </text>
          <text
            x={width}
            y={height + 13}
            textAnchor="end"
            className="fill-fg-muted text-[10px] tabular-nums"
          >
            {dayOf(report.to)}
          </text>
        </svg>
      )}
    </div>
  );
}

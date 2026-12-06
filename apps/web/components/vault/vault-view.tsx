"use client";

import { Dialog } from "@repo/ui/dialog";
import Link from "next/link";
import { useState } from "react";
import { Loading, useLive } from "@/components/live/live";
import { AmountDialog, type Kind } from "./amount-dialog";
import { Balance } from "./balance";
import { useVault } from "./live";
import { Rows } from "./rows";
import { Share } from "./share";

const link =
  "text-fg-muted underline decoration-border-strong underline-offset-2 transition-colors hover:text-fg hover:decoration-fg-muted";

// The vault's mix leads: one bar from all HBAR to all USDC shows what it holds, the 25–75% range
// it stays in, this round's target and the trade that moved it. The visitor's share sits beside
// it, and value against holding and the result per round below.
export function VaultView() {
  const { error } = useLive();
  const live = useVault();
  // `opening` remounts the dialog's content each time it opens, so it starts empty.
  const [dialog, setDialog] = useState({ kind: "deposit" as Kind, open: false, opening: 0 });
  if (!live) return <Loading error={error} />;
  const { phase, round, vault, visitor } = live;
  // The contract refuses deposits and withdrawals from its decision until the round settles.
  const locked = phase === "Wait";

  return (
    <div className="flex flex-col gap-10 px-6 pt-1 pb-28">
      <div className="grid items-start gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <Balance phase={phase} round={round} vault={vault} />
        <Share
          vault={vault}
          visitor={visitor}
          locked={locked}
          opensAgainAt={round.opensAgainAt}
          onOpen={(kind) => setDialog((d) => ({ kind, open: true, opening: d.opening + 1 }))}
        />
      </div>
      <Rows
        vault={vault}
        current={round.n}
        pastResults={live.pastResults}
        history={live.history}
        since={live.since}
      />
      <p className="type-caption text-fg-muted">
        The vault&rsquo;s rules are in the docs:{" "}
        <Link href="/docs/the-vault" className={link}>
          The vault
        </Link>{" "}
        and{" "}
        <Link href="/docs/profit-and-first-loss" className={link}>
          Profit and first loss
        </Link>
        . Its trades are on the{" "}
        <Link href="/app/rounds" className={link}>
          rounds
        </Link>
        .
      </p>
      <Dialog
        open={dialog.open && visitor !== null}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
      >
        {visitor && (
          <AmountDialog
            key={dialog.opening}
            kind={dialog.kind}
            vault={vault}
            visitor={visitor}
            locked={locked}
            opensAgainAt={round.opensAgainAt}
            profitShare={live.profitShare}
            onDone={() => setDialog((d) => ({ ...d, open: false }))}
          />
        )}
      </Dialog>
    </div>
  );
}

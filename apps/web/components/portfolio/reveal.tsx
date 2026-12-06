"use client";

import { Button } from "@repo/ui/button";
import { RiCheckLine } from "@repo/ui/icons";
import { useState } from "react";
import { useLive } from "@/components/live/live";
import { useWallet, walletError } from "@/components/live/wallet";
import { HcsLink } from "@/components/rounds/lib";
import { whenOf } from "@/components/rounds/live";
import { fmt, n, pct } from "@/components/vault/format";
import { explorer, HEDERA } from "@/lib/chain/deployment";
import {
  encodeCall,
  type Mine,
  recoverProb,
  saltOf,
  secretMessage,
  type Snapshot,
} from "@/lib/chain/live";

type Step = "idle" | "signing" | "sending";

// The one thing done in place: a quiet line for the visitor's sealed forecast in the open round,
// shown only during Reveal. Revealing asks the wallet for a signature (the seal's secret comes from
// it, so no key lives in the browser), sends the reveal, and leaves a line with its transaction.
export function RevealLine({ snapshot, mine }: { snapshot: Snapshot; mine: Mine }) {
  const { send, sign } = useWallet();
  const { refresh } = useLive();
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState("");
  // The probability this page just revealed, until the next read of the contract shows it.
  const [sent, setSent] = useState<number | null>(null);

  const roundId = snapshot.roundId;
  const revealed = snapshot.history.rounds
    .get(roundId)
    ?.reveals.find((x) => x.agent === mine.account);
  const p = revealed?.p ?? sent;
  const bond = `${fmt(mine.bond, 2)} HBAR bond`;

  async function reveal() {
    setError("");
    setStep("signing");
    try {
      const salt = saltOf(await sign(secretMessage(roundId)));
      const bps = recoverProb(roundId, mine.account, salt, mine.commitHash!);
      if (bps === null) {
        setError("This wallet's secret does not match the sealed forecast.");
        return;
      }
      setStep("sending");
      await send({ to: HEDERA.rounds, data: encodeCall.reveal(bps, salt) });
      setSent(bps / 10_000);
      await refresh();
    } catch (e) {
      setError(walletError(e));
    } finally {
      setStep("idle");
    }
  }

  return (
    <div
      role="status"
      className="flex min-h-[3.25rem] flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border py-2.5 type-body-sm"
    >
      {mine.revealed || sent !== null ? (
        <p className="flex flex-wrap items-center gap-x-1.5 text-fg-muted">
          <RiCheckLine className="size-4 text-fg" aria-hidden />
          <span className="text-fg">Revealed</span>
          <span className="tabular-nums">
            {p !== null && `${pct(p)} `}in round {n(roundId)}, {bond}.
          </span>
          {revealed && <HcsLink href={explorer("transaction", revealed.tx)}>Transaction</HcsLink>}
        </p>
      ) : (
        <>
          <p className="flex flex-wrap items-center gap-x-1.5 text-fg-muted">
            <span aria-hidden className="size-1.5 rounded-full bg-accent" />
            <span className="text-fg">1 forecast to reveal</span>
            <span aria-hidden className="max-sm:hidden">
              ·
            </span>
            <span className="tabular-nums max-sm:basis-full">
              {step === "signing"
                ? "Sign the message in your wallet to open the seal"
                : step === "sending"
                  ? "Sending the reveal to the contract"
                  : `Round ${n(roundId)}, ${bond}. Reveal by ${whenOf(snapshot.revealEnd)} or the bond goes to the vault.`}
            </span>
          </p>
          <Button size="sm" loading={step !== "idle"} onClick={reveal}>
            Reveal
          </Button>
          {error && <p className="basis-full type-caption text-danger">{error}</p>}
        </>
      )}
    </div>
  );
}

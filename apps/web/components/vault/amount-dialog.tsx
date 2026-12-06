"use client";

import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { DialogBody, DialogContent, DialogHeader, DialogTitle } from "@repo/ui/dialog";
import { RiLockLine } from "@repo/ui/icons";
import Link from "next/link";
import { type FormEvent, type ReactNode, useId, useRef, useState } from "react";
import { useLive } from "@/components/live/live";
import { useWallet, walletError } from "@/components/live/wallet";
import { HEDERA } from "@/lib/chain/deployment";
import { encodeCall } from "@/lib/chain/live";
import { fmt, pct } from "./format";
import type { Vault, Visitor } from "./live";

export type Kind = "deposit" | "withdraw";

/** The contract takes any amount above zero; this is the smallest the field's two decimals name. */
const minAmount = 0.01;
/** HBAR a deposit leaves in the wallet, so it can still pay the network fee. */
const feeRoom = 1;

type Check = { value: number; error: null } | { value: null; error: string };

function check(raw: string, max: number, kind: Kind): Check {
  const text = raw.trim().replace(/,/g, "");
  if (text === "") return { value: null, error: "Enter an amount." };
  const value = Number(text);
  if (!/^\d*\.?\d*$/.test(text) || !Number.isFinite(value))
    return { value: null, error: "Enter a number, like 5 or 2.5." };
  if (value < minAmount) return { value: null, error: `The minimum is ${minAmount} HBAR.` };
  if (value > max + 1e-9)
    return {
      value: null,
      error:
        kind === "deposit"
          ? `You can deposit up to ${fmt(max, 2)} HBAR; ${feeRoom} HBAR stays for the network fee.`
          : `Your share is worth ${fmt(max, 2)} HBAR.`,
    };
  return { value, error: null };
}

// Deposit or Withdraw, inside the page's Dialog, sent from the visitor's wallet. The amount is in
// HBAR either way: what goes in from the wallet, or how much of the visitor's share comes out, which
// the contract pays in HBAR after selling the USDC part on SaucerSwap. The page mounts it afresh
// for every opening, so each starts empty, and keeps it while it closes, so its content doesn't
// blank mid-exit.
export function AmountDialog({
  kind,
  vault,
  visitor,
  locked,
  opensAgainAt,
  profitShare,
  onDone,
}: {
  kind: Kind;
  vault: Vault;
  visitor: Visitor;
  locked: boolean;
  opensAgainAt: string;
  profitShare: number;
  onDone: () => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const { send } = useWallet();
  const { refresh } = useLive();
  const deposit = kind === "deposit";
  // Two decimals, rounded down, so Max never asks for more than there is.
  const max =
    Math.floor((deposit ? Math.max(0, visitor.wallet - feeRoom) : visitor.worth) * 100) / 100;
  const [raw, setRaw] = useState("");
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState("");
  const result = check(raw, max, kind);
  const showError = result.error !== null && (tried || raw.trim() !== "");
  const amount = result.value ?? 0;
  const all = !deposit && amount >= max - 1e-9;
  const shares = all ? visitor.shares : amount / vault.sharePrice;
  const after = deposit ? visitor.shares + shares : visitor.shares - shares;
  const total = deposit ? vault.shares + shares : vault.shares - shares;
  const title = deposit ? "Deposit" : "Withdraw";

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTried(true);
    if (result.value === null || locked || sending) return;
    setSending(true);
    setFailure("");
    try {
      if (deposit) {
        await send({ to: HEDERA.rounds, data: encodeCall.deposit(), hbar: amount });
      } else {
        // A withdrawal is sent in shares, in the contract's units. All of them go as exactly what
        // the visitor holds, so no dust stays behind.
        const asked = BigInt(Math.floor(shares * 1e8));
        const units = all || asked > visitor.shareUnits ? visitor.shareUnits : asked;
        await send({ to: HEDERA.rounds, data: encodeCall.withdraw(units) });
      }
      await refresh();
      onDone();
    } catch (error) {
      setFailure(walletError(error));
      setSending(false);
    }
  }

  return (
    <DialogContent
      // A dialog opened from a button should land in its field.
      initialFocus={input}
      footer={
        <Button
          type="submit"
          form={`${id}-form`}
          className="w-full"
          loading={sending}
          disabled={locked}
        >
          {result.value === null ? title : `${title} ${fmt(amount, 2)} HBAR`}
        </Button>
      }
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>
      <DialogBody>
        <form id={`${id}-form`} noValidate onSubmit={submit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor={`${id}-amount`} className="type-body-sm font-medium">
                {deposit ? "Amount" : "Amount of your share"}
              </label>
              <span className="type-caption text-fg-muted tabular-nums">
                {deposit
                  ? `Wallet ${fmt(visitor.wallet, 2)} HBAR`
                  : `Your share ${fmt(visitor.worth, 2)} HBAR`}
              </span>
            </div>
            <div
              className={cn(
                "flex h-11 items-center gap-2 rounded-xl pr-1.5 pl-3.5 inset-ring transition-shadow focus-within:inset-ring-2 forced-colors:border",
                showError
                  ? "inset-ring-fg focus-within:inset-ring-fg"
                  : "inset-ring-border-strong focus-within:inset-ring-accent",
              )}
            >
              <input
                ref={input}
                id={`${id}-amount`}
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                value={raw}
                disabled={sending}
                onChange={(e) => setRaw(e.target.value)}
                aria-invalid={showError || undefined}
                aria-describedby={showError ? `${id}-error` : undefined}
                className="min-w-0 flex-1 bg-transparent type-body-lg tabular-nums outline-none placeholder:text-fg-muted/50"
              />
              <span className="type-body-sm text-fg-muted">HBAR</span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 px-2.5"
                disabled={sending || max < minAmount}
                onClick={() => setRaw(max.toFixed(2))}
              >
                Max
              </Button>
            </div>
            {showError && (
              <p id={`${id}-error`} className="type-caption text-fg">
                {result.error}
              </p>
            )}
          </div>

          <dl className="flex flex-col gap-2 border-t border-border pt-4 type-body-sm tabular-nums">
            <Line label="You get">
              {result.value === null
                ? "–"
                : deposit
                  ? `${fmt(shares, 2)} shares`
                  : `about ${fmt(all ? visitor.worth : amount, 2)} HBAR`}
            </Line>
            <Line label="Share price">{fmt(vault.sharePrice, 4)} HBAR</Line>
            <Line label="Your share after">
              {result.value === null
                ? "–"
                : `${fmt(after * vault.sharePrice, 2)} HBAR · ${pct(total > 0 ? after / total : 0, 2)}`}
            </Line>
          </dl>

          {locked ? (
            <p className="flex items-center gap-1.5 type-caption text-fg-muted">
              <RiLockLine className="size-3.5 shrink-0" />
              Closed while the round waits. Open again at {opensAgainAt}.
            </p>
          ) : (
            <p className="type-caption text-pretty text-fg-muted">
              {deposit
                ? `You share the vault's gains and losses against holding, after the agents' ${pct(profitShare, 0)} of a profit and the bonds' first loss. `
                : "You are paid in HBAR only: the contract sells your part of the USDC on SaucerSwap. "}
              <Link
                href={deposit ? "/docs/profit-and-first-loss" : "/docs/the-vault"}
                className="text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent"
              >
                {deposit ? "Profit and first loss" : "The vault"}
              </Link>
            </p>
          )}
          {failure && (
            <p role="alert" className="type-caption text-fg">
              {failure}
            </p>
          )}
        </form>
      </DialogBody>
    </DialogContent>
  );
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-fg-muted">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

"use client";

import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { RiLockLine } from "@repo/ui/icons";
import { useState } from "react";
import { useWallet, walletError } from "@/components/live/wallet";
import { Hint } from "@/components/rounds/lib";
import type { Kind } from "./amount-dialog";
import { dollars, fmt, pct, signed, tone } from "./format";
import type { Vault, Visitor } from "./live";

// The visitor's part of the pool and the two ways to change it. Both lock during Wait. Without a
// wallet the card keeps its place and offers to connect one.
export function Share({
  vault,
  visitor,
  locked,
  opensAgainAt,
  onOpen,
}: {
  vault: Vault;
  visitor: Visitor | null;
  locked: boolean;
  opensAgainAt: string;
  onOpen: (kind: Kind) => void;
}) {
  const { account, available, connect } = useWallet();
  const [error, setError] = useState("");
  const has = visitor !== null && visitor.shareUnits > 0n;
  const part = visitor && vault.shares ? visitor.shares / vault.shares : 0;
  const gain = visitor ? visitor.worth - visitor.deposited : 0;
  const note = visitor
    ? locked
      ? `Closed while the round waits. Open again at ${opensAgainAt}.`
      : `Wallet ${fmt(visitor.wallet, 2)} HBAR`
    : available
      ? error
      : "A browser wallet such as MetaMask is needed.";

  return (
    <section
      aria-labelledby="vault-share"
      className="flex flex-col border-border lg:border-l lg:pl-8"
    >
      <h2 id="vault-share" className="type-heading-sm">
        Your share
      </h2>
      <p className="mt-5 flex items-baseline gap-1.5 type-heading-lg leading-none tabular-nums">
        {visitor ? fmt(visitor.worth, 2) : "–"}
        <span className="type-body-sm text-fg-muted">HBAR</span>
      </p>
      <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 type-caption text-fg-muted tabular-nums">
        {!visitor ? (
          <span>Connect a wallet to see your share</span>
        ) : has ? (
          <>
            <span>{pct(part, 2)} of the vault</span>
            <span aria-hidden>·</span>
            <Hint
              label={
                <>
                  {fmt(visitor.shares, 2)} shares at {fmt(vault.sharePrice, 4)} HBAR. You put in{" "}
                  {fmt(visitor.deposited, 2)} HBAR; today it is {fmt(vault.hbar * part, 2)} HBAR and{" "}
                  {dollars(vault.usdc * part)} USDC.
                </>
              }
              align="end"
            >
              <span
                className={cn(
                  "cursor-default underline decoration-dotted underline-offset-2",
                  tone(gain),
                )}
              >
                {signed(gain, 2)} HBAR
              </span>
            </Hint>
          </>
        ) : (
          <span>You hold no shares</span>
        )}
      </p>

      <div className="mt-5 flex gap-2">
        {visitor ? (
          <>
            <Button
              size="sm"
              className="flex-1 lg:flex-none"
              disabled={locked}
              startIcon={locked ? <RiLockLine /> : undefined}
              onClick={() => onOpen("deposit")}
            >
              Deposit
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="flex-1 lg:flex-none"
              disabled={locked || !has}
              startIcon={locked ? <RiLockLine /> : undefined}
              onClick={() => onOpen("withdraw")}
            >
              Withdraw
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            className="flex-1 lg:flex-none"
            disabled={!available}
            // Connected, with its share still being read.
            loading={account !== null}
            onClick={() => {
              setError("");
              connect().catch((e: unknown) => setError(walletError(e)));
            }}
          >
            Connect wallet
          </Button>
        )}
      </div>
      {note && <p className="mt-3 type-caption text-fg-muted tabular-nums">{note}</p>}
    </section>
  );
}

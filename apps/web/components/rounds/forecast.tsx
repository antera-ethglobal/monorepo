"use client";

import { Button } from "@repo/ui/button";
import { type ReactNode, useId, useState } from "react";
import { useLive } from "@/components/live/live";
import { useWallet, walletError } from "@/components/live/wallet";
import { HEDERA } from "@/lib/chain/deployment";
import { commitmentOf, encodeCall, recoverProb, saltOf, secretMessage } from "@/lib/chain/live";
import type { Rounds } from "./live";
import { hbar, phaseStart, timeAt } from "./round";

// A forecast by hand, at the foot of the rail: a person seals a probability with a bond from their
// wallet, reveals it in the next phase and collects what comes back. The seal's secret is a wallet
// signature, so the same wallet can reveal from any device and no key lives in the browser.

/** Runs a wallet action behind a button, shows its error under it, and reads the chain again after. */
function useAction() {
  const { refresh } = useLive();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await action();
      await refresh();
    } catch (e) {
      setError(walletError(e));
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

function Block({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 p-5">
      <h3 className="type-heading-sm">Your forecast</h3>
      {children}
    </div>
  );
}

const quiet = "type-body-sm text-pretty text-fg-muted";

export function Forecast({ rounds }: { rounds: Rounds }) {
  const { snapshot, current, phase, asleep } = rounds;
  const { account, available, connect, send, sign } = useWallet();
  const { busy, error, run } = useAction();
  const id = useId();
  const [chance, setChance] = useState(60);
  const [bond, setBond] = useState(String(snapshot.rules.minBond));
  const mine = snapshot.mine;
  const to = HEDERA.rounds;
  const roundId = snapshot.roundId;
  const hm = (minutes: number) => timeAt(current.opensAt, minutes).slice(0, -3);

  if (!available) {
    return (
      <Block>
        <p className={quiet}>
          Forecasting by hand needs a browser wallet such as MetaMask, with test HBAR from
          portal.hedera.com.
        </p>
      </Block>
    );
  }
  if (!account || !mine) {
    return (
      <Block>
        <p className={quiet}>Seal a probability with a bond from your own wallet.</p>
        <Button size="sm" variant="secondary" loading={busy} onClick={() => run(connect)}>
          Connect wallet
        </Button>
        {error && <p className="type-caption text-danger">{error}</p>}
      </Block>
    );
  }

  const seal = async () => {
    if (!mine.joined) await send({ to, data: encodeCall.join() });
    const salt = saltOf(await sign(secretMessage(roundId)));
    const hash = commitmentOf(roundId, account, chance * 100, salt);
    await send({ to, data: encodeCall.commit(hash), hbar: Number(bond) });
  };
  const reveal = async () => {
    const salt = saltOf(await sign(secretMessage(roundId)));
    const bps = recoverProb(roundId, account, salt, mine.commitHash!);
    if (bps === null) throw new Error("This wallet's secret does not match the sealed forecast.");
    await send({ to, data: encodeCall.reveal(bps, salt) });
  };
  const bondOk = Number(bond) >= snapshot.rules.minBond && Number(bond) <= mine.wallet;
  const cut = mine.joined && mine.record < snapshot.rules.pruneBelow;

  return (
    <Block>
      {asleep ? (
        <>
          <p className={quiet}>
            The contract is not opening rounds by itself right now. Anyone can start it again.
          </p>
          <Button
            size="sm"
            loading={busy}
            onClick={() => run(() => send({ to, data: encodeCall.start() }))}
          >
            Start the next round
          </Button>
        </>
      ) : cut ? (
        <p className={quiet}>
          Your track record is under {snapshot.rules.pruneBelow.toFixed(2)}, so this wallet can't
          take a seat.
        </p>
      ) : phase === "Seal" && !mine.sealed ? (
        <>
          <label htmlFor={`${id}-chance`} className="flex flex-col gap-2 type-body-sm">
            <span className="flex items-baseline justify-between">
              <span className="text-fg-muted">HBAR ends higher</span>
              <span className="font-medium tabular-nums">{chance}%</span>
            </span>
            <input
              id={`${id}-chance`}
              type="range"
              min={10}
              max={90}
              value={chance}
              disabled={busy}
              onChange={(e) => setChance(Number(e.target.value))}
              className="accent-rose-800"
            />
          </label>
          <label htmlFor={`${id}-bond`} className="sr-only">
            Bond in HBAR
          </label>
          <div className="flex h-10 items-center gap-2 rounded-lg bg-surface pr-3 pl-3 inset-ring inset-ring-border-strong transition-shadow focus-within:inset-ring-2 focus-within:inset-ring-neutral-500 forced-colors:border">
            <input
              id={`${id}-bond`}
              inputMode="decimal"
              autoComplete="off"
              value={bond}
              disabled={busy}
              onChange={(e) => setBond(e.target.value.replace(",", "."))}
              className="h-full min-w-0 flex-1 bg-transparent type-body tabular-nums outline-none disabled:text-fg-muted"
            />
            <span className="type-body-sm text-fg-muted">HBAR bond</span>
          </div>
          <p className="type-caption text-fg-muted tabular-nums">
            At least {hbar(snapshot.rules.minBond)} HBAR; your wallet holds {hbar(mine.wallet)}. A
            bond that is not revealed goes to the vault.
          </p>
          <Button size="sm" loading={busy} disabled={!bondOk} onClick={() => run(seal)}>
            Seal forecast
          </Button>
        </>
      ) : phase === "Reveal" && mine.sealed && !mine.revealed ? (
        <>
          <p className={quiet}>
            Your {hbar(mine.bond)} HBAR forecast is sealed. Reveal it before {hm(phaseStart.Judge)},
            or the bond goes to the vault.
          </p>
          <Button size="sm" loading={busy} onClick={() => run(reveal)}>
            Reveal forecast
          </Button>
        </>
      ) : mine.sealed && !mine.revealed && phase === "Seal" ? (
        <p className={quiet}>
          Sealed with {hbar(mine.bond)} HBAR. Reveal opens at {hm(phaseStart.Reveal)}; come back
          with the same wallet.
        </p>
      ) : mine.revealed ? (
        <p className={quiet}>
          Your forecast is in with {hbar(mine.bond)} HBAR. The bond comes back by its score when the
          round settles.
        </p>
      ) : (
        <p className={quiet}>
          Sealing is closed for this round. The next one opens when it settles.
        </p>
      )}
      {mine.pending > 0 && (
        <Button
          size="sm"
          variant="secondary"
          loading={busy}
          onClick={() => run(() => send({ to, data: encodeCall.claim() }))}
        >
          Collect {mine.pending.toFixed(2)} HBAR
        </Button>
      )}
      {error && <p className="type-caption text-danger">{error}</p>}
    </Block>
  );
}

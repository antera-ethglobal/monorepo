"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { nowSec } from "@/lib/chain/clock";
import { fetchFleet, type Named } from "@/lib/chain/ens";
import { fetchPrints, fetchSnapshot, type Print, type Snapshot } from "@/lib/chain/live";
import { useWallet } from "./wallet";
import { HEDERA } from "@/lib/chain/deployment";

// The contract, its history and the names, read again every few seconds for every page under /app.
// There is no server in between: the browser reads Hedera's relay and mirror node and Sepolia.

const refreshMs = 8000;
const fleetMs = 60_000;
// The names take seconds to read from Sepolia, so the last fleet read is kept across reloads.
const fleetKey = `antera.fleet.${HEDERA.network}`;
/** The price chart starts this long before a round opens. */
export const leadSec = 360;

type Live = {
  /** Null until the first read is in. */
  snapshot: Snapshot | null;
  /** Chainlink's prints around the open round. */
  prints: Print[];
  /** Why the last read failed, or an empty string. */
  error: string;
  /** Reads again right away, after the visitor sent a transaction. */
  refresh: () => Promise<void>;
};

const Context = createContext<Live | null>(null);

export function LiveProvider({ children }: { children: ReactNode }) {
  const { account } = useWallet();
  const [chain, setChain] = useState<Awaited<ReturnType<typeof fetchSnapshot>> | null>(null);
  const [fleet, setFleet] = useState<Named[] | null>(null);
  const [prints, setPrints] = useState<Print[]>([]);
  const [error, setError] = useState("");
  const reading = useRef<Promise<void> | null>(null);

  const read = useCallback(async () => {
    try {
      const next = await fetchSnapshot(account);
      const open = next.history.rounds.get(next.roundId);
      setChain(next);
      setError("");
      if (open) setPrints(await fetchPrints(open.openedAt - leadSec, nowSec()));
    } catch {
      setError(`${HEDERA.label} did not answer. Trying again…`);
    }
  }, [account]);

  // A read already under way began before the caller's transaction, so it is waited out and
  // followed by a fresh one.
  const refresh = useCallback(async () => {
    await reading.current;
    reading.current = read().finally(() => {
      reading.current = null;
    });
    await reading.current;
  }, [read]);

  useEffect(() => {
    const poll = () => {
      if (!reading.current) void refresh();
    };
    const first = setTimeout(poll, 0);
    const id = setInterval(poll, refreshMs);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [refresh]);

  useEffect(() => {
    const readFleet = () =>
      void fetchFleet().then((next) => {
        if (next.length === 0) return;
        setFleet(next);
        localStorage.setItem(fleetKey, JSON.stringify(next));
      });
    const first = setTimeout(() => {
      const kept = localStorage.getItem(fleetKey);
      if (kept) setFleet(JSON.parse(kept) as Named[]);
      readFleet();
    }, 0);
    const id = setInterval(readFleet, fleetMs);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  const snapshot = useMemo<Snapshot | null>(
    () => chain && { ...chain, fleet: fleet ?? [], fleetKnown: fleet !== null },
    [chain, fleet],
  );
  const live = useMemo(
    () => ({ snapshot, prints, error, refresh }),
    [snapshot, prints, error, refresh],
  );
  return <Context.Provider value={live}>{children}</Context.Provider>;
}

export const useLive = () => useContext(Context)!;

/** Network time in seconds, ticking every second. */
export function useNow() {
  const [now, setNow] = useState(nowSec);
  useEffect(() => {
    const id = setInterval(() => setNow(nowSec()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** Shown in place of a page's body until the first read is in. */
export function Loading({ error }: { error: string }) {
  return (
    <p className="px-6 pt-1 type-body-sm text-fg-muted">
      {error || `Reading the contract on ${HEDERA.label}…`}
    </p>
  );
}

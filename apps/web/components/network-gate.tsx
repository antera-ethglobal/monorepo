"use client";

import { type ReactNode, useSyncExternalStore } from "react";
import type { Network } from "@/lib/chain/deployment";

const subscribe = () => () => {};

// The server draws every page for testnet, since modules there can't see the visitor's cookie.
// For another network the page is drawn in the browser only, so the server's testnet text never
// meets the browser's and hydration has nothing to disagree about.
export function NetworkGate({ network, children }: { network: Network; children: ReactNode }) {
  const inBrowser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  if (network === "testnet" || inBrowser) return children;
  return null;
}

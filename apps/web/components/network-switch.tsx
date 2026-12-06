"use client";

import { cn } from "@repo/ui/cn";
import { setCookie } from "@/components/app-cookies";
import { HEDERA, type Network, networkCookie } from "@/lib/chain/deployment";

const options: { value: Network; label: string }[] = [
  { value: "testnet", label: "Testnet" },
  { value: "mainnet", label: "Mainnet" },
];

// Picks the Hedera network the whole site reads and writes. The choice goes in a cookie and the
// page reloads, because the chain clients are made once, when their modules load.
export function NetworkSwitch({ className }: { className?: string }) {
  return (
    <div
      role="radiogroup"
      aria-label="Hedera network"
      className={cn("flex rounded-xl bg-rose-800/5 p-0.5 type-caption", className)}
    >
      {options.map((o) => {
        const active = o.value === HEDERA.network;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => {
              if (active) return;
              setCookie(networkCookie, o.value);
              window.location.reload();
            }}
            className={cn(
              "flex-1 rounded-[10px] px-2.5 py-1 font-medium transition-colors outline-none focus-visible:outline-2 focus-visible:outline-accent",
              active ? "bg-white text-fg shadow-xs" : "text-fg-muted hover:text-fg",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

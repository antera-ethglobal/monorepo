"use client";

import { cn } from "@repo/ui/cn";
import {
  RiCheckLine,
  RiExpandUpDownLine,
  RiExternalLinkLine,
  RiFileCopyLine,
  RiLogoutBoxRLine,
} from "@repo/ui/icons";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@repo/ui/menu";
import { useState } from "react";
import { explorer, HEDERA } from "@/lib/chain/deployment";
import { useLive } from "./live/live";
import { useWallet, walletError } from "./live/wallet";
import { shortHash } from "./rounds/round";
import { sidebarLabel } from "./sidebar-motion";

const hbar = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

const trigger =
  "flex w-full items-center gap-2.5 overflow-hidden rounded-xl p-1 text-left text-fg transition-colors outline-none hover:bg-rose-800/5 focus-visible:outline-2 focus-visible:outline-accent data-popup-open:bg-rose-800/5";
const avatar =
  "size-8 shrink-0 rounded-full bg-[conic-gradient(var(--color-rose-300),var(--color-rose-800),var(--color-amber-300),var(--color-rose-300))]";
// Fixed width, so the text is clipped rather than rewrapped while the sidebar animates.
const label = cn("flex w-[150px] shrink-0 flex-col leading-tight", sidebarLabel);

// The account at the foot of the sidebar: the visitor's wallet on the chosen Hedera network. Without
// one connected it is the button that connects it. Folded, only the avatar shows and the menu opens
// to the right; the avatar never moves between the two states.
export function AccountMenu({ folded }: { folded: boolean }) {
  const { account, available, connect, disconnect } = useWallet();
  const { snapshot } = useLive();
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  if (!account) {
    return (
      <button
        type="button"
        aria-label={folded ? "Connect wallet" : undefined}
        onClick={() => {
          setError("");
          connect().catch((e: unknown) => setError(walletError(e)));
        }}
        className={trigger}
      >
        <span className={cn(avatar, "opacity-40")} />
        <span className={label}>
          <span className="truncate type-body-sm font-medium">Connect wallet</span>
          <span className="truncate type-caption text-fg-muted">
            {error || (available ? HEDERA.label : "Needs a browser wallet")}
          </span>
        </span>
      </button>
    );
  }

  const balance = snapshot?.mine?.wallet;
  return (
    <Menu>
      <MenuTrigger
        aria-label={folded ? `Account ${shortHash(account)}` : undefined}
        className={trigger}
      >
        <span className={avatar} />
        <span className={label}>
          <span className="truncate type-body-sm font-mono font-medium">{shortHash(account)}</span>
          <span className="truncate type-caption text-fg-muted">{HEDERA.label}</span>
        </span>
        <RiExpandUpDownLine className={cn("mr-1.5 size-4 shrink-0 text-fg-muted", sidebarLabel)} />
      </MenuTrigger>
      <MenuContent
        side={folded ? "right" : "top"}
        align={folded ? "end" : "start"}
        className={folded ? "w-56" : "w-(--anchor-width)"}
      >
        <div className="flex flex-col gap-0.5 px-3 pt-2 pb-1.5">
          <span className="type-caption text-fg-muted">Balance</span>
          <span className="font-mono tabular-nums">
            {balance === undefined ? "…" : `${hbar.format(balance)} HBAR`}
          </span>
        </div>
        <MenuSeparator />
        <MenuItem
          closeOnClick={false}
          icon={copied ? <RiCheckLine className="text-success!" /> : <RiFileCopyLine />}
          onClick={() => {
            void navigator.clipboard.writeText(account);
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
          }}
        >
          {copied ? "Copied" : "Copy address"}
        </MenuItem>
        <MenuItem
          icon={<RiExternalLinkLine />}
          onClick={() => window.open(explorer("account", account), "_blank", "noreferrer")}
        >
          View on HashScan
        </MenuItem>
        {disconnect && (
          <MenuItem icon={<RiLogoutBoxRLine />} onClick={() => void disconnect()}>
            Disconnect
          </MenuItem>
        )}
      </MenuContent>
    </Menu>
  );
}

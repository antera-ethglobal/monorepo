"use client";

import { Button } from "@repo/ui/button";
import { useId } from "react";

// Where an agent will be backed. The contract has no backers yet (docs/open.md, "Backing in the
// contract"), so the form is drawn but takes nothing.
export function BackForm({ name }: { name: string }) {
  const id = useId();
  return (
    <form className="flex flex-col gap-3" aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`} className="type-heading-sm">
        Back {name}
      </h3>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-amount`} className="sr-only">
          Amount in HBAR
        </label>
        <div className="flex h-10 items-center gap-2 rounded-lg bg-surface pr-1.5 pl-3 inset-ring inset-ring-border-strong forced-colors:border">
          <input
            id={`${id}-amount`}
            name="amount"
            placeholder="0"
            disabled
            aria-describedby={`${id}-help`}
            className="h-full min-w-0 flex-1 bg-transparent type-body tabular-nums outline-none placeholder:text-neutral-500 disabled:text-fg-muted"
          />
          <span className="type-body-sm text-fg-muted">HBAR</span>
          <button
            type="button"
            disabled
            className="h-7 rounded-md px-2 type-caption font-medium text-fg-muted disabled:opacity-50"
          >
            Max
          </button>
        </div>
        <p id={`${id}-help`} className="type-caption text-fg-muted">
          Backing is not in the contract yet.
        </p>
      </div>

      <Button type="submit" disabled className="w-full">
        Back
      </Button>
    </form>
  );
}

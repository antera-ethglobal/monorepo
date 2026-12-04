import { Button } from "@repo/ui/button";
import type { ReactNode } from "react";

const variants = ["primary", "secondary", "ghost", "danger"] as const;
const sizes = ["md", "sm"] as const;
const fills = ["var(--color-accent)", "var(--color-rose-300)", "#2563eb"];

// Stand-in icons until an icon set is chosen.
function Plus() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M8 3v10M3 8h10" strokeLinecap="round" />
    </svg>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-24 type-caption text-fg-muted">{label}</span>
      {children}
    </div>
  );
}

export default function ButtonPage() {
  return (
    <div className="flex flex-col gap-8">
      {sizes.map((size) => (
        <section key={size} className="flex flex-col gap-3">
          <h2 className="type-label text-fg-muted">Size {size}</h2>
          {variants.map((variant) => (
            <Row key={variant} label={variant}>
              <Button variant={variant} size={size}>
                Deposit
              </Button>
              <Button variant={variant} size={size} startIcon={<Plus />}>
                Back agent
              </Button>
              <Button variant={variant} size={size} endIcon={<Arrow />}>
                Continue
              </Button>
              <Button variant={variant} size={size} iconOnly aria-label="Add">
                <Plus />
              </Button>
              <Button variant={variant} size={size} startIcon={<Plus />} loading>
                Back agent
              </Button>
              <Button variant={variant} size={size} disabled>
                Disabled
              </Button>
            </Row>
          ))}
        </section>
      ))}
      <section className="flex flex-col gap-3">
        <h2 className="type-label text-fg-muted">Primary with fill</h2>
        {fills.map((fill) => (
          <Row key={fill} label={fill}>
            <Button fill={fill}>Deposit</Button>
            <Button fill={fill} startIcon={<Plus />}>
              Back agent
            </Button>
            <Button fill={fill} iconOnly aria-label="Add">
              <Plus />
            </Button>
            <Button fill={fill} startIcon={<Plus />} loading>
              Back agent
            </Button>
            <Button fill={fill} disabled>
              Disabled
            </Button>
          </Row>
        ))}
      </section>
    </div>
  );
}

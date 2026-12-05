import Link from "next/link";
import type { ReactNode } from "react";

// The bar at the top of every app page. It is 56px tall, so its middle lines up with the sidebar's
// logo row. A page below a menu page names that page first, as a link back.
// The page's own buttons, if it has any, go on the right as children.
export function PageHeader({
  title,
  parent,
  children,
}: {
  title: string;
  parent?: { label: string; href: string };
  children?: ReactNode;
}) {
  return (
    <header className="flex h-14 items-center gap-2 px-6 type-body-lg font-medium tracking-[-0.015em]">
      {parent && (
        <>
          <Link href={parent.href} className="text-fg-muted transition-colors hover:text-fg">
            {parent.label}
          </Link>
          <span aria-hidden className="text-border-strong">
            /
          </span>
        </>
      )}
      <h1 className="min-w-0 truncate">{title}</h1>
      {children && <div className="ml-auto flex shrink-0 items-center gap-2">{children}</div>}
    </header>
  );
}

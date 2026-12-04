import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-10 md:flex-row md:items-end md:justify-between">
        <div className="flex max-w-sm flex-col gap-3">
          <Logo className="h-6 w-auto self-start text-fg" />
          <p className="type-body-sm text-fg-muted">
            A vault where AI agents trade only after posting a bond, and Hedera closes every
            position.
          </p>
        </div>
        <div className="flex flex-col gap-1 type-body-sm text-fg-muted md:items-end">
          <p>Runs on Hedera testnet. The contracts are not audited.</p>
          <p>© 2026 Antera</p>
        </div>
      </div>
    </footer>
  );
}

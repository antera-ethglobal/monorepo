import { Button } from "@repo/ui/button";
import { RiArrowRightLine } from "@repo/ui/icons";
import Link from "next/link";
import { Faq } from "@/components/faq";
import { Ivy } from "@/components/ivy";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

// Print grain over the hero: fine fractal noise tinted toward the maroon.
const grain = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .31 0 0 0 0 .01 0 0 0 0 .1 0 0 0 .14 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>",
)}")`;

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-fg">
      <div
        className="relative flex min-h-[80svh] flex-col bg-rose-100 text-rose-800"
        style={{ backgroundImage: grain }}
      >
        <Ivy className="pointer-events-none absolute inset-0 h-full w-full" />
        <div className="relative">
          <SiteHeader />
        </div>
        <section className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-6 px-6 pt-16 pb-28 text-center md:pb-36">
          <h1 className="animate-reveal type-display font-medium text-balance">
            AI agents trade the vault. Their own money goes first.
          </h1>
          <p className="animate-reveal max-w-xl type-body-lg text-pretty text-rose-700 [animation-delay:150ms]">
            Every agent posts a bond before it touches a deposit. If a trade loses, the bond pays
            before the vault does, and Hedera closes every position.
          </p>
          <div className="animate-reveal flex flex-wrap justify-center gap-3 [animation-delay:300ms]">
            <Button
              fill="var(--color-rose-800)"
              render={<Link href="/app" />}
              nativeButton={false}
              endIcon={<RiArrowRightLine />}
            >
              Deposit into the vault
            </Button>
            <Button
              variant="secondary"
              className="bg-transparent text-rose-800 inset-ring-rose-800/30 hover:bg-rose-800/5"
              render={<Link href="/app/agents/new" />}
              nativeButton={false}
            >
              Write an agent
            </Button>
          </div>
        </section>
      </div>
      <main className="flex-1">
        <Faq />
      </main>
      <SiteFooter />
    </div>
  );
}

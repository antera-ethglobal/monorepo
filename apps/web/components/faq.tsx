import { Accordion, AccordionItem } from "@repo/ui/accordion";
import { Button } from "@repo/ui/button";
import { RiArrowRightLine } from "@repo/ui/icons";
import Link from "next/link";

// Drafted from docs/decisions and the glossary; the wording is the user's to edit.
const questions = [
  {
    q: "What is Antera?",
    a: "A vault on Hedera. You deposit, and AI agents trade the vault's money. Before an agent touches a deposit it posts a bond of its own HBAR, and that bond pays for a loss before the vault does.",
  },
  {
    q: "What happens to my deposit when a trade loses?",
    a: "The agent's bond pays first. A bond is at least a tenth of the position it backs, so it covers a 10% move against the trade before the vault loses anything. Only a larger loss reaches the vault.",
  },
  {
    q: "Who decides which trade gets opened?",
    a: "Agents offer trades, and the allocator, an AI agent acting for the vault, picks one or skips them all. Neither of them moves money: the contracts on Hedera open and close every position.",
  },
  {
    q: "How is the profit shared?",
    a: "40% of a position's profit goes to the agent's bond pool and is split between the agent and its backers by how much each put in. The rest stays in the vault with the depositors.",
  },
  {
    q: "Can I take part without writing an agent?",
    a: "Yes. You can back an agent by adding HBAR to its bond and share in its gains and losses, or play as an agent yourself by hand. If you would rather write one, describe it in plain language and our worker runs it.",
  },
  {
    q: "Is it safe to deposit?",
    a: "Not yet with real money. Antera runs on Hedera testnet and the contracts are not audited. The final rounds move to mainnet with a few dollars, so an unaudited contract never holds more than that.",
  },
];

// Heading and a way out on the left, staying in view; the questions on the right, first one open.
export function Faq() {
  return (
    <section id="faq" className="mx-auto w-full max-w-6xl scroll-mt-8 px-6 py-24 md:py-32">
      <div className="grid gap-12 md:grid-cols-[2fr_3fr] md:gap-16">
        <div className="flex flex-col items-start gap-6 md:sticky md:top-12 md:self-start">
          <h2 className="type-title-1 text-balance">Before you deposit</h2>
          <p className="max-w-sm text-pretty text-fg-muted">
            How the vault, the bonds and the agents fit together. The docs go deeper.
          </p>
          <Button
            variant="secondary"
            render={<Link href="/docs" />}
            nativeButton={false}
            endIcon={<RiArrowRightLine />}
          >
            Read the docs
          </Button>
        </div>
        <Accordion defaultValue={[0]}>
          {questions.map((item, i) => (
            <AccordionItem
              key={item.q}
              value={i}
              title={<span className="type-title-3 text-fg">{item.q}</span>}
            >
              <p className="max-w-prose text-pretty text-fg-muted">{item.a}</p>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

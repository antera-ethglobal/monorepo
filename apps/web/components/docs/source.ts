import { readFile } from "node:fs/promises";
import path from "node:path";
import { type DocsPage, hrefOf, pages, slugify } from "./pages";

export type DocsHeading = { id: string; title: string; level: 2 | 3 };
export type SearchEntry = { href: string; title: string; hint: string; text: string };

export const readSource = (slug: string) =>
  readFile(path.join(process.cwd(), "content/docs", `${slug}.mdx`), "utf8");

export function headingsOf(source: string): DocsHeading[] {
  const headings: DocsHeading[] = [];
  let inCode = false;
  for (const line of source.split("\n")) {
    if (line.startsWith("```")) inCode = !inCode;
    const match = !inCode && /^(##|###) (.+)$/.exec(line);
    if (match) {
      const title = match[2]!.replace(/[*_`]/g, "").trim();
      headings.push({ id: slugify(title), title, level: match[1] === "##" ? 2 : 3 });
    }
  }
  return headings;
}

/**
 * The site's public address for a request. Behind a reverse proxy the request's own URL names the
 * local server, so the host and protocol come from the headers the proxy passes on.
 */
export function originOf(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  const protocol = request.headers.get("x-forwarded-proto") ?? url.protocol.slice(0, -1);
  return `${protocol}://${host}`;
}

/** The page as plain Markdown: the page's own components become text, links become absolute. */
export function toMarkdown(page: DocsPage, source: string, origin = "") {
  const body = source
    .replace(/<Cards pages="([^"]+)" \/>/g, (_, slugs: string) =>
      slugs
        .split(" ")
        .map((slug) => {
          const target = pages.find((p) => p.slug === slug)!;
          return `- [${target.title}](${hrefOf(slug)}): ${target.blurb}`;
        })
        .join("\n"),
    )
    .replace(/<Callout>\s*([\s\S]*?)\s*<\/Callout>/g, (_, text: string) =>
      text
        .split("\n")
        .map((line) => `> ${line.trim()}`)
        .join("\n"),
    )
    .replace(/^<[A-Z][^>]*\/>\n/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/\]\(\//g, `](${origin}/`)
    .trim();
  return `# ${page.title}\n\n${body}\n`;
}

/** Every page and every heading, for the search. */
export async function searchIndex(): Promise<SearchEntry[]> {
  const sources = await Promise.all(pages.map((page) => readSource(page.slug)));
  return [
    ...pages.map((page) => ({
      href: hrefOf(page.slug),
      title: page.title,
      hint: page.group,
      text: page.blurb,
    })),
    ...pages.flatMap((page, i) =>
      headingsOf(sources[i]!).map((heading) => ({
        href: `${hrefOf(page.slug)}#${heading.id}`,
        title: heading.title,
        hint: page.title,
        text: "",
      })),
    ),
  ];
}

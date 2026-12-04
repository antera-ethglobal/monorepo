import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Type scale classes from styles.css; a later one replaces an earlier one.
const typeScale = [
  "display",
  "title-1",
  "title-2",
  "title-3",
  "heading-lg",
  "heading-md",
  "heading-sm",
  "body-lg",
  "body",
  "body-sm",
  "caption",
  "label",
];

const twMerge = extendTailwindMerge<"type">({
  extend: { classGroups: { type: [{ type: typeScale }] } },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

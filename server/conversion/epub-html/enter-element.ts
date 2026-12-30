import type { DefaultTreeAdapterTypes as Tree } from "parse5";
import type { Emphasis } from "./emphasis.ts";
import { findEmphasis } from "./find-emphasis.ts";
import { readAttribute } from "./read-attribute.ts";
import type { EmphasisRule } from "./read-rules.ts";

export type Place = Readonly<{
  /** The elements around, from the outside in. */
  around: readonly Tree.Element[];
  /** What the book's styles ask for. */
  wanted: Emphasis;
  /** What the HTML elements give by themselves. */
  shown: Emphasis;
}>;

const headings = /^(?:h[1-6]|th)$/;

/** What an element looks like in a browser without any styles. */
function readDefault(element: Tree.Element): Partial<Emphasis> {
  const { tagName: tag } = element;
  const classes = readAttribute(element, "class").split(/\s+/);
  return {
    ...(/^(?:em|i|cite|dfn|var|address)$/.test(tag) && { italic: true }),
    ...(/^(?:b|strong|h[1-6]|th)$/.test(tag) && { bold: true }),
    ...(classes.includes("smallcaps") && { smallCaps: true }),
  };
}

/** Moves into an element, and finds how the text in it should look. */
export function enterElement(
  element: Tree.Element,
  { around, wanted, shown }: Place,
  rules: readonly EmphasisRule[],
): Place {
  const elements = [...around, element];
  const usual = readDefault(element);
  const styled = findEmphasis(elements, rules);
  // Headings keep the look they have in every converted page.
  const own = headings.test(element.tagName) ? { bold: true } : {};
  return {
    around: elements,
    wanted: { ...wanted, ...usual, ...styled, ...own },
    shown: { ...shown, ...usual },
  };
}

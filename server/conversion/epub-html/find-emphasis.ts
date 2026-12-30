import type { DefaultTreeAdapterTypes as Tree } from "parse5";
import parse from "postcss-safe-parser";
import type { Emphasis } from "./emphasis.ts";
import { matchesPath } from "./matches-path.ts";
import { readAttribute } from "./read-attribute.ts";
import { readDeclarations } from "./read-declarations.ts";
import type { EmphasisRule } from "./read-rules.ts";

function readOwnStyle(element: Tree.Element): readonly Partial<Emphasis>[] {
  const style = readAttribute(element, "style");
  if (style === "") return [];
  return readDeclarations(parse(style).nodes).map(({ emphasis }) => emphasis);
}

/** What a book's styles say about the last of some nested elements. */
export function findEmphasis(
  elements: readonly Tree.Element[],
  rules: readonly EmphasisRule[],
): Partial<Emphasis> {
  const element = elements.at(-1);
  const found = rules
    .filter(({ path }) => matchesPath(elements, path))
    .map(({ emphasis }) => emphasis);
  const own = element ? readOwnStyle(element) : [];
  return [...found, ...own].reduce((all, next) => ({ ...all, ...next }), {});
}

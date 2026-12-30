import parse from "postcss-safe-parser";
import type { Emphasis } from "./emphasis.ts";
import { readDeclarations } from "./read-declarations.ts";
import { readSelector, type Compound } from "./read-selector.ts";

export type EmphasisRule = Readonly<{
  path: readonly Compound[];
  /** Of two rules for one element, the heavier one counts. */
  weight: number;
  emphasis: Partial<Emphasis>;
}>;

const important = 1_000_000;
const weigh = (path: readonly Compound[]) =>
  path.reduce(
    (sum, { id, classes, tag }) =>
      sum + (id ? 10_000 : 0) + classes.length * 100 + (tag ? 1 : 0),
    0,
  );

/**
 * Finds the rules of a style sheet that make text italic, bold or small
 * capitals, lightest first. Rules for only some screens or for print are left out.
 */
export function readRules(css: string): readonly EmphasisRule[] {
  return parse(css)
    .nodes.flatMap((node) => {
      if (node.type !== "rule") return [];
      const settings = readDeclarations(node.nodes);
      if (settings.length === 0) return [];
      return readSelector(node.selector).flatMap((path) =>
        settings.map(({ emphasis, isImportant }) => {
          const weight = weigh(path) + (isImportant ? important : 0);
          return { path, weight, emphasis };
        }),
      );
    })
    .toSorted((a, b) => a.weight - b.weight);
}

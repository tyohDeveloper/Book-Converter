import { enterElement, type Place } from "./enter-element.ts";
import { markEmphasis } from "./mark-emphasis.ts";
import type { Chapter } from "./read-chapter.ts";
import { readRules } from "./read-rules.ts";

const plain = { italic: false, bold: false, smallCaps: false };
const outside: Place = { around: [], wanted: plain, shown: plain };

/** Keeps the emphasis that a text file gets from its style sheets. */
export function styleChapter(
  chapter: Chapter,
  sheets: readonly string[],
): Chapter {
  const rules = readRules(sheets.join("\n"));
  const place = chapter.around.reduce(
    (outer, element) => enterElement(element, outer, rules),
    outside,
  );
  return { ...chapter, nodes: markEmphasis(chapter.nodes, place, rules) };
}

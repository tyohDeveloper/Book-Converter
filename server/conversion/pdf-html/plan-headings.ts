import type { PdfBlock } from "./pdf-document-schema.ts";

/** Null marks a further line of the title, which is not a heading. */
type Level = number | null;

/**
 * Gives each heading its HTML level. The reader numbers sizes, so a title page
 * can use up several. Here the title is 1, the lines set once below it are not
 * headings, and the sizes that follow count from 2 without gaps.
 */
export function planHeadings(blocks: readonly PdfBlock[]): readonly Level[] {
  const sizes = blocks
    .filter(({ kind }) => kind === "heading")
    .map(({ level }) => level ?? 6);
  const isRepeated = (size: number) =>
    sizes.indexOf(size) !== sizes.lastIndexOf(size);
  const firstRepeated = sizes.findIndex(isRepeated);
  const titleLines = firstRepeated === -1 ? 1 : firstRepeated;
  // bug: pdf-heading-levels
  const ranks = sizes
    .slice(titleLines)
    .filter((size, index, rest) => rest.indexOf(size) === index)
    .sort((a, b) => a - b);
  let previous = 1;
  return sizes.map((size, index) => {
    if (index < titleLines) return index === 0 ? 1 : null;
    previous = Math.min(ranks.indexOf(size) + 2, previous + 1, 6);
    return previous;
  });
}

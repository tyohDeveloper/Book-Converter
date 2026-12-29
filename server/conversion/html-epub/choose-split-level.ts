/** Longer than most chapters; a longer file is slow to open in some readers. */
const maxWords = 20_000;

const countWords = (html: string) =>
  html.replace(/<[^>]*>/g, " ").match(/\S+/g)?.length ?? 0;

/** The words in the longest piece when headings up to this level start one. */
function measureLongest(
  sections: readonly (readonly [level: number, words: number])[],
  splitLevel: number,
): number {
  let longest = 0;
  let current = 0;
  for (const [level, words] of sections) {
    current = level <= splitLevel ? words : current + words;
    longest = Math.max(longest, current);
  }
  return longest;
}

/**
 * The heading level that starts a new file in the EPUB. It is the highest one
 * used more than once, because a book title at the top is not a chapter. If its
 * pieces are too long, they are parts of a book, and a lower level is better.
 */
export function chooseSplitLevel(html: string): number {
  // The space keeps a heading at the very start out of the first piece.
  const [start = "", ...rest] = ` ${html}`.split(/(?=<h[1-6]\b)/);
  const sections = [
    [7, countWords(start)] as const,
    ...rest.map((piece) => [Number(piece[2]), countWords(piece)] as const),
  ];
  const choices = [1, 2, 3]
    .filter((wanted) => sections.filter(([l]) => l === wanted).length > 1)
    .map((level) => ({ level, longest: measureLongest(sections, level) }));
  const shortest = Math.min(...choices.map(({ longest }) => longest));
  const enough = Math.max(maxWords, shortest);
  return choices.find(({ longest }) => longest <= enough)?.level ?? 1;
}

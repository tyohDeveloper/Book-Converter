/** Letters and digits only, so that quotes and hyphens do not count. */
export const toWords = (text: string): string =>
  text
    .normalize("NFKC")
    .replace(/[-\u2010-\u2015]+/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/** The paragraphs of a Project Gutenberg text, without its legal notices. */
export function readParagraphs(text: string): readonly string[] {
  const lines = text.replaceAll("\r", "");
  const starts = [
    ...lines.matchAll(/\*\*\* ?START OF.*\n|\*END.*SMALL PRINT.*\n/g),
  ];
  const start = starts.findLast(({ index }) => index < lines.length / 2);
  const from = start ? start.index + start[0].length : 0;
  const body = lines
    .slice(from)
    .split(/\n(?:\*\*\* ?END OF|End of .*Gutenberg)/i);
  return (body[0] ?? "")
    .split(/\n\s*\n/)
    .map(toWords)
    .filter(Boolean);
}

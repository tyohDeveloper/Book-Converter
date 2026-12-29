import type { PdfBlock } from "./pdf-document-schema.ts";

type Span = Readonly<{ offset: number; length: number }>;

/** A last line of a paragraph is well short of a full one. */
const shortLine = 0.88;
const endsSentence = /[.?!:]["'”’)\]]*$/;
const isContentsEntry = /(?:\. ?){4,}\s*[\divxlc]+$/i;

/** Keeps the parts of spans that lie in a stretch of the text. */
const cut = <T extends Span>(spans: readonly T[], from: number, to: number) =>
  spans
    .map((span) => {
      const start = Math.max(span.offset, from);
      const end = Math.min(span.offset + span.length, to);
      return { ...span, offset: start - from, length: end - start };
    })
    .filter(({ length }) => length > 0);

function slice(block: PdfBlock, from: number, to: number): PdfBlock {
  const styles = cut(block.styles, from, to);
  const footnoteRefs = cut(block.footnoteRefs, from, to);
  const { link, ...rest } = block;
  const part = { ...rest, text: block.text.slice(from, to), styles };
  // Only the first part is what a marker points to.
  const isTarget = from === 0 && link !== undefined;
  return { ...part, footnoteRefs, ...(isTarget ? { link } : {}) };
}

/** Separates paragraphs that the reader left together in one block. */
export function splitBlock(
  block: PdfBlock,
  fullLine: number,
): readonly PdfBlock[] {
  const lines = block.text.split("\n");
  // bug: pdf-merged-paragraphs
  const isEnd = (line: string) =>
    isContentsEntry.test(line) ||
    (line.length < fullLine * shortLine && endsSentence.test(line));
  let start = 0;
  let end = -1;
  return lines.flatMap((line, index) => {
    end += line.length + 1;
    if (index < lines.length - 1 && !isEnd(line)) return [];
    const part = slice(block, start, end);
    start = end + 1;
    return [part];
  });
}

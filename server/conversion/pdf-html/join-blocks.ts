import type { PdfBlock } from "./pdf-document-schema.ts";

type Part = PdfBlock & Readonly<{ isOpen: boolean }>;

const shift = <T extends { offset: number }>(spans: readonly T[], by: number) =>
  spans.map((span) => ({ ...span, offset: span.offset + by }));

function append(first: PdfBlock, next: PdfBlock): Part {
  const by = first.text.length + 1;
  return {
    ...first,
    text: `${first.text}\n${next.text}`,
    styles: [...first.styles, ...shift(next.styles, by)],
    footnoteRefs: [...first.footnoteRefs, ...shift(next.footnoteRefs, by)],
    isOpen: next.continuesOnNext !== undefined,
  };
}

/** Joins the parts of a paragraph that a page, column or note divides. */
export function joinBlocks(blocks: readonly PdfBlock[]): readonly PdfBlock[] {
  const joined: Part[] = [];
  let openAt = -1;
  for (const block of blocks) {
    const open = joined[openAt];
    if (block.continuesFromPrev !== undefined && open?.isOpen) {
      joined[openAt] = append(open, block);
      continue;
    }
    joined.push({ ...block, isOpen: block.continuesOnNext !== undefined });
    // A note stands between the parts of a paragraph without ending it.
    if (block.kind !== "note") openAt = joined.length - 1;
  }
  return joined;
}

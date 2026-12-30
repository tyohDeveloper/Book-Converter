import type { PdfBlock } from "./pdf-document-schema.ts";

type Part = PdfBlock & Readonly<{ isOpen: boolean }>;

const shift = <T extends Readonly<{ offset: number }>>(
  spans: readonly T[],
  by: number,
) => spans.map((span) => ({ ...span, offset: span.offset + by }));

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

/**
 * Joins the parts of a paragraph that a page, column or note divides. Notes
 * continue notes and text continues text, whatever stands between them.
 * Pictures continue nothing.
 */
export function joinBlocks(blocks: readonly PdfBlock[]): readonly PdfBlock[] {
  const joined: Part[] = [];
  const latest = { note: -1, text: -1 };
  for (const block of blocks) {
    if (block.picture) {
      joined.push({ ...block, isOpen: false });
      continue;
    }
    const flow = block.kind === "note" ? "note" : "text";
    const open = joined[latest[flow]];
    if (block.continuesFromPrev !== undefined && open?.isOpen) {
      joined[latest[flow]] = append(open, block);
      continue;
    }
    joined.push({ ...block, isOpen: block.continuesOnNext !== undefined });
    latest[flow] = joined.length - 1;
  }
  return joined;
}

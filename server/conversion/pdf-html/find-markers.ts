import type { PdfPage } from "./pdf-document-schema.ts";

export type Marker = Readonly<{
  page: number;
  block: number;
  offset: number;
  id: string;
}>;

/**
 * Lists the raised numbers and signs that can refer to a note. One after a
 * single letter, as in "x 1", is an index in a formula.
 */
export function findMarkers(pages: readonly PdfPage[]): readonly Marker[] {
  return pages.flatMap(({ blocks }, page) =>
    blocks.flatMap(({ kind, text, footnoteRefs }, block) => {
      if (kind === "formula" || kind === "note") return [];
      return footnoteRefs
        .filter(({ offset }) =>
          /(?:\p{L}{3}|[.,;:?!)\]"'”’])\s*$/u.test(text.slice(0, offset)),
        )
        .map(({ id, offset }) => ({ page, block, offset, id }));
    }),
  );
}

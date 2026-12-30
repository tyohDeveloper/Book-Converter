import type { PdfPage } from "./pdf-document-schema.ts";

export type Note = Readonly<{ page: number; block: number; id: string }>;

/**
 * Lists the notes that start with a number or sign. The text decides, because
 * the reader gives a note it could not number the number of the one before.
 */
export function findNotes(pages: readonly PdfPage[]): readonly Note[] {
  return pages.flatMap(({ blocks }, page) =>
    blocks.flatMap(({ kind, text }, block) => {
      const id = /^(\d{1,4}|[*†‡§¶]{1,3})(?=[.)\s])/.exec(text)?.[1];
      return kind === "note" && id ? [{ page, block, id }] : [];
    }),
  );
}

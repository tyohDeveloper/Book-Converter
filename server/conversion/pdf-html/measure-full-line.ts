import type { PdfBlock } from "./pdf-document-schema.ts";

/** The usual length of a line that is not the last of its paragraph. */
export function measureFullLine(blocks: readonly PdfBlock[]): number {
  const lengths = blocks
    .filter(({ kind }) => kind === "body")
    .flatMap(({ text }) => text.split("\n").slice(0, -1))
    .map((line) => line.length)
    .sort((a, b) => a - b);
  return lengths[Math.floor(lengths.length / 2)] ?? 0;
}

// Reads a PDF and writes what it found as JSON. It runs as a program of its
// own, so a PDF that hangs or crashes the reader cannot stop the server.
//
// EXCEPTION E-3 (C-24, C-27): pdf-semantic-text is new and little used. It gave
// the best result of the readers measured. Owner David Hoyt; approved
// 2026-12-29; expires 2027-12-29; renew if it is maintained and still the best.
// Details: docs/EXCEPTIONS.md.
import { readFile, writeFile } from "node:fs/promises";
import { argv } from "node:process";
import { extract } from "pdf-semantic-text";
import { z } from "zod";
import { mergePictures } from "./conversion/pdf-html/merge-pictures.ts";
import { openPictures } from "./platform/open-pictures.ts";

const [input, output] = z.tuple([z.string(), z.string()]).parse(argv.slice(2));
const pdf = await readFile(input);
const drawPicture = await openPictures(pdf);
const { pages } = await extract(pdf, { concurrency: 1 });
const drawn = pages.map(({ pageIndex, blocks }) => ({
  blocks: mergePictures(blocks).map((block) =>
    block.kind === "image" || block.kind === "figure"
      ? { ...block, picture: drawPicture(pageIndex - 1, block.bbox) }
      : block,
  ),
}));
await writeFile(output, JSON.stringify({ schemaVersion: 1, pages: drawn }));

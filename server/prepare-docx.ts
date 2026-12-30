// Rewrites a Word file so that pandoc finds all its text. It runs as a program
// of its own, so a file that is too large or damaged cannot stop the server.
import { readFile, writeFile } from "node:fs/promises";
import { argv } from "node:process";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { z } from "zod";
import { evenRows } from "./conversion/docx-html/even-rows.ts";
import { exposeText } from "./conversion/docx-html/expose-text.ts";
import { readProperties } from "./conversion/docx-html/read-properties.ts";
import { useTransitionalNames } from "./conversion/docx-html/use-transitional-names.ts";

/** Unpacked, all parts together. The upload limit is 100 MB, packed. */
const maxBytes = 500 * 1024 * 1024;

const [input, output] = z.tuple([z.string(), z.string()]).parse(argv.slice(2));
let bytes = 0;
const parts = unzipSync(await readFile(input), {
  filter: ({ originalSize }) => {
    bytes += originalSize;
    if (bytes > maxBytes) throw new Error("The file unpacks to too much.");
    return true;
  },
});
const readPart = (name: string) => strFromU8(parts[name] ?? Buffer.of());
const properties = readProperties(
  readPart("docProps/core.xml"),
  readPart("word/styles.xml"),
);
const prepared = Object.entries(parts).map(([name, content]) => {
  // bug: word-emf-wmf-pictures
  if (!/\.(?:xml|rels)$/i.test(name)) return [name, content] as const;
  const text = evenRows(exposeText(useTransitionalNames(strFromU8(content))));
  return [name, strToU8(text)] as const;
});
await writeFile(output, zipSync(Object.fromEntries(prepared), { level: 0 }));
await writeFile(`${output}.json`, JSON.stringify(properties));

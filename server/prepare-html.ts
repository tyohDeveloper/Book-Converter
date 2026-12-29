// Cleans an HTML page and writes, beside the output path, the page and the
// settings that pandoc makes an EPUB from, and a report for the server. It is a
// program of its own, so a page that is too large cannot stop the server.
import { readFile, writeFile } from "node:fs/promises";
import { argv } from "node:process";
import { z } from "zod";
import { closeEmptyTags } from "./conversion/html-epub/close-empty-tags.ts";
import { epubDetailsSchema } from "./conversion/html-epub/epub-details-schema.ts";
import { prepareBook } from "./conversion/html-epub/prepare-book.ts";

/** Uses the encoding the page names, or else UTF-8 if it is valid UTF-8. */
function decode(content: Buffer): string {
  const head = content.toString("latin1", 0, 2048);
  const named = /(?:charset|encoding)\s*=\s*["']?([\w-]+)/i.exec(head)?.[1];
  try {
    return new TextDecoder(named ?? "utf-8", { fatal: !named }).decode(content);
  } catch {
    return new TextDecoder("windows-1252").decode(content);
  }
}

const [input, output, fileName, details] = z
  .tuple([z.string(), z.string(), z.string(), z.string()])
  .parse(argv.slice(2));
const text = decode(await readFile(input));
const page = input.endsWith(".xhtml") ? closeEmptyTags(text) : text;
const given = epubDetailsSchema.parse(JSON.parse(details));
const book = prepareBook(page, given, fileName);
const { title, author, language } = book.details;
const defaults = {
  "split-level": book.splitLevel,
  metadata: { title, lang: language, ...(author && { author: [author] }) },
};
await writeFile(`${output}.html`, book.html);
// JSON is YAML too.
await writeFile(`${output}.yaml`, JSON.stringify(defaults));
const report = { missingPictures: book.missingPictures, title, author };
await writeFile(`${output}.json`, JSON.stringify(report));

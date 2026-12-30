// Cleans an HTML page and writes, beside the output path, the page and the
// settings that pandoc makes an EPUB from, and a report for the server. It is a
// program of its own, so a page that is too large cannot stop the server.
import { readFile, writeFile } from "node:fs/promises";
import { argv } from "node:process";
import { z } from "zod";
import { decodePage } from "./platform/decode-page.ts";
import { closeEmptyTags } from "./conversion/html-epub/close-empty-tags.ts";
import { epubDetailsSchema } from "./conversion/html-epub/epub-details-schema.ts";
import { prepareBook } from "./conversion/html-epub/prepare-book.ts";

const [input, output, fileName, details] = z
  .tuple([z.string(), z.string(), z.string(), z.string()])
  .parse(argv.slice(2));
const text = decodePage(await readFile(input));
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

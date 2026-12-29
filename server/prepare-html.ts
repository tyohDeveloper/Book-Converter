// Cleans one or more HTML pages and writes, beside the output path, the page and the
// settings that pandoc makes an EPUB from, and a report for the server. It is a
// program of its own, so a page that is too large cannot stop the server.
import { readFile, writeFile } from "node:fs/promises";
import { argv } from "node:process";
import { z } from "zod";
import { decodePage } from "./platform/decode-page.ts";
import { bindPages } from "./conversion/html-epub/bind-pages.ts";
import { closeEmptyTags } from "./conversion/html-epub/close-empty-tags.ts";
import { epubDetailsSchema } from "./conversion/html-epub/epub-details-schema.ts";
import { prepareBook } from "./conversion/html-epub/prepare-book.ts";

const [output, details, ...files] = z
  .tuple([z.string(), z.string()])
  .rest(z.string())
  .parse(argv.slice(2));
// Each file comes as its path and the name the user knows it by.
const names = files.filter((_file, index) => index % 2 === 1);
const pages = await Promise.all(
  names.map(async (name, index) => {
    const path = files[index * 2] ?? "";
    const text = decodePage(await readFile(path));
    const html = path.endsWith(".xhtml") ? closeEmptyTags(text) : text;
    return { name, html };
  }),
);
const [first = { name: "", html: "" }] = pages;
const page = pages.length === 1 ? first.html : bindPages(pages);
const given = epubDetailsSchema.parse(JSON.parse(details));
const fileName = first.name.replace(/\.x?html?$/i, "");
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

// Puts the text and pictures of an EPUB into one HTML page, and writes a report
// beside it. It is a program of its own, so a file that is too large or damaged
// cannot stop the server.
import { readFile, writeFile } from "node:fs/promises";
import { argv } from "node:process";
import { strFromU8, unzipSync } from "fflate";
import { z } from "zod";
import { decodePage } from "./platform/decode-page.ts";
import { epubStyle } from "./conversion/epub-html/epub-style.ts";
import { isProtected } from "./conversion/epub-html/is-protected.ts";
import { joinChapters } from "./conversion/epub-html/join-chapters.ts";
import { readChapter } from "./conversion/epub-html/read-chapter.ts";
import { readPackage } from "./conversion/epub-html/read-package.ts";
import { styleChapter } from "./conversion/epub-html/style-chapter.ts";
import { closeEmptyTags } from "./conversion/html-epub/close-empty-tags.ts";
import { renderPage } from "./conversion/pdf-html/render-page.ts";

/** Unpacked, all used parts together. The upload limit is 100 MB, packed. */
const maxBytes = 500 * 1024 * 1024;
const unused = /\.(?:ttf|otf|woff2?|mp3|m4a|mp4|m4v|webm|ogg|js)$/i;

const [input, output, fileName] = z
  .tuple([z.string(), z.string(), z.string()])
  .parse(argv.slice(2));
let bytes = 0;
const parts = unzipSync(await readFile(input), {
  filter: ({ name, originalSize }) => {
    if (unused.test(name)) return false;
    bytes += originalSize;
    if (bytes > maxBytes) throw new Error("The file unpacks to too much.");
    return true;
  },
});
const readPart = (name: string) => strFromU8(parts[name] ?? Buffer.of());

const container = readPart("META-INF/container.xml");
const opfPath = /\sfull-path\s*=\s*["']([^"']+)/.exec(container)?.[1] ?? "";
const book = readPackage(readPart(opfPath), opfPath);
const title = book.title || fileName;
const { author, language } = book;
const encryption = readPart("META-INF/encryption.xml");
const report = { missingPictures: 0, title, author };
if (isProtected(encryption, book.spine)) {
  const problem = "protected";
  await writeFile(`${output}.json`, JSON.stringify({ ...report, problem }));
} else {
  const pictures = Object.entries(book.types).flatMap(([path, type]) => {
    const content = parts[path];
    if (!content || !type.startsWith("image/")) return [];
    const data = Buffer.from(content).toString("base64");
    return [
      [path, `data:${type.replace(/jpg$/, "jpeg")};base64,${data}`] as const,
    ];
  });
  const chapters = book.spine.flatMap((path, index) => {
    const content = parts[path];
    if (!content) return [];
    const page = closeEmptyTags(decodePage(Buffer.from(content)));
    const chapter = readChapter(page, path, index);
    const sheets = chapter.sheets.map(
      (sheet) => sheet.css || readPart(sheet.path),
    );
    return [styleChapter(chapter, sheets)];
  });
  if (chapters.length === 0) throw new Error("The file names no text.");
  const { html, missingPictures } = joinChapters(
    chapters,
    Object.fromEntries(pictures),
    language,
  );
  const options = { style: epubStyle, author, language };
  await writeFile(output, renderPage(title, html, options));
  const done = { ...report, missingPictures };
  await writeFile(`${output}.json`, JSON.stringify(done));
}

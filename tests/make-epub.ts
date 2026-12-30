import { strToU8, zipSync } from "fflate";

const page = (body: string) =>
  `<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title/><link rel="stylesheet" href="book.css"/></head><body>${body}</body></html>`;

const parts = {
  mimetype: "application/epub+zip",
  "META-INF/container.xml":
    '<container><rootfiles><rootfile full-path="OEBPS/book.opf"/></rootfiles></container>',
  "OEBPS/book.opf": `<package><metadata><dc:title>Life &amp; Times</dc:title><dc:creator>A. Writer</dc:creator><dc:language>fr</dc:language></metadata>
    <manifest><item id="one" href="one.xhtml" media-type="application/xhtml+xml"/><item id="two" href="two.xhtml" media-type="application/xhtml+xml"/><item id="dot" href="dot.png" media-type="image/png"/></manifest>
    <spine><itemref idref="one"/><itemref idref="two"/></spine></package>`,
  "OEBPS/one.xhtml": page(
    '<h1>Première</h1><p class="said"><a href="two.xhtml#two">Next</a></p>',
  ),
  "OEBPS/two.xhtml": page(
    '<h1 id="two">Deux</h1><p><img src="dot.png" alt="Dot"/></p>',
  ),
  "OEBPS/book.css": ".said { font-style: italic }",
  "OEBPS/dot.png": "png",
};

/** A short book of two text files and a picture; `changes` replaces parts. */
export function makeEpub(changes: Readonly<Record<string, string>>): Buffer {
  const files = Object.entries({ ...parts, ...changes }).map(
    ([name, content]) => [name, strToU8(content)] as const,
  );
  return Buffer.from(zipSync(Object.fromEntries(files)));
}

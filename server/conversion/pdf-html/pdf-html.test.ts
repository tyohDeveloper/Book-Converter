import { describe, expect, test } from "vitest";
import { joinLines } from "./join-lines.ts";
import { mergePictures } from "./merge-pictures.ts";
import type { PdfBlock } from "./pdf-document-schema.ts";
import { renderBlocks } from "./render-blocks.ts";
import { renderPage } from "./render-page.ts";

const block = (text: string, rest: Partial<PdfBlock> = {}): PdfBlock => ({
  kind: "body",
  text,
  footnoteRefs: [],
  styles: [],
  ...rest,
});
const render = (...pages: PdfBlock[][]) =>
  renderBlocks({
    pages: pages.map((blocks) => ({ blocks })),
  });
const lines = (text: string, ...compounds: string[]) =>
  joinLines(text, new Set(compounds))
    .map((piece) => piece.text)
    .join("");
const starts = { continuesOnNext: "page" };
const ends = { continuesFromPrev: "page" };
const heading = (text: string, level: number) =>
  block(text, { kind: "heading", level });

const picture = { png: "iVBO", width: 72, height: 36 };
const box = (x: number, width: number) => ({ x, y: 0, width, height: 10 });
const region = (kind: string, text: string, bbox: ReturnType<typeof box>) => ({
  kind,
  text,
  bbox,
});

describe("pictures", () => {
  test("a picture shows at its size, described by its text", () => {
    const html = render([block('x\n"1"', { kind: "figure", picture })]);
    expect(html).toBe(
      '<figure><img src="data:image/png;base64,iVBO" width="96" height="48" alt="Picture with the text: x &quot;1&quot;"></figure>',
    );
    expect(render([block("", { kind: "image", picture })])).toContain(
      'alt="Picture without a description"',
    );
  });
  test("a picture does not interrupt a paragraph", () => {
    const html = render(
      [block("It went", starts)],
      [block("", { kind: "image", picture }), block("on.", ends)],
    );
    expect(html).toMatch(/^<p>It went on.<\/p>\n<figure>/);
  });
  test("reports of one picture become one, and neighbours stay apart", () => {
    const merged = mergePictures([
      region("figure", "x", box(0, 100)),
      region("body", "Text.", box(0, 100)),
      region("figure", "y", box(2, 100)),
      region("image", "", box(101, 100)),
    ]);
    expect(merged).toEqual([
      region("figure", "x\ny", box(0, 102)),
      region("body", "Text.", box(0, 100)),
      region("image", "", box(101, 100)),
    ]);
  });
});

describe("page breaks", () => {
  test("a paragraph over a page break is one paragraph", () => {
    const pages = [[block("It went on", starts)], [block("and on.", ends)]];
    expect(render(...pages)).toBe("<p>It went on and on.</p>");
  });
  test("two paragraphs at a page break stay apart", () => {
    const html = render([block("One.")], [block("Two.")]);
    expect(html).toBe("<p>One.</p>\n<p>Two.</p>");
  });
  test("a note, header and page number do not interrupt a paragraph", () => {
    const html = render(
      [block("It went", starts), block("1 See.", { kind: "note" })],
      [
        block("THE BOOK", { kind: "header" }),
        block("on.", ends),
        block("7", { kind: "page-number" }),
      ],
    );
    expect(html).toBe('<p>It went on.</p>\n<p class="note">1 See.</p>');
  });
  test("a paragraph can run over three pages, and a word over two", () => {
    const middle = block("sider this", { ...starts, ...ends });
    const html = render(
      [block("We con-", starts)],
      [middle],
      [
        block("done.", {
          ...ends,
          styles: [{ offset: 0, length: 4, italic: true }],
        }),
      ],
    );
    expect(html).toBe("<p>We consider this <em>done</em>.</p>");
  });
  test("a part marked as a rest with nothing open is kept", () => {
    expect(render([block("and on.", ends)])).toBe("<p>and on.</p>");
  });
});

describe("lines", () => {
  test.each([
    ["a divided word", "consider-\nation", "consideration"],
    ["a compound ending in capitals", "Anglo-\nSaxon", "Anglo-Saxon"],
    ["a longer compound", "out-of-the-\nway", "out-of-the-way"],
    ["a dash", "well -\nknown", "well -known"],
    ["plain lines", "one\ntwo", "one two"],
  ])("joins %s", (_, text, expected) => {
    expect(lines(text)).toBe(expected);
  });
  test("keeps a hyphen the book prints elsewhere", () => {
    expect(lines("good-\nhumoured", "good-humoured")).toBe("good-humoured");
    const html = render([block("A good-humoured man, good-\nhumoured.")]);
    expect(html).toContain("man, good-humoured.");
  });
});

describe("paragraphs the reader left together", () => {
  const full = "x".repeat(59);
  test("a short line that ends a sentence ends the paragraph", () => {
    const text = `${full}\n${full}\nHe did not.\n${full}\nend.`;
    const html = render([block(text)]);
    expect(html.match(/<p>/g)).toHaveLength(2);
    expect(html).toContain("He did not.</p>\n<p>x");
  });
  test("a full line that ends a sentence does not", () => {
    const text = `${full}.\n${full}\n${full}\nend.`;
    expect(render([block(text)]).match(/<p>/g)).toHaveLength(1);
  });
  test("each contents entry is a line of its own, with its own emphasis", () => {
    const text = "One . . . . . 3\nTwo . . . . . 9";
    const styles = [{ offset: 16, length: 3, italic: true }];
    const html = "<p>One . . . . . 3</p>\n<p><em>Two</em> . . . . . 9</p>";
    expect(render([block(text, { styles })])).toBe(html);
  });
});

describe("notes", () => {
  const marker = (text: string, id: string) =>
    block(`${text} ${id}`, {
      footnoteRefs: [{ id, offset: text.length + 1, length: id.length }],
    });
  const note = (text: string, rest: Partial<PdfBlock> = {}) =>
    block(text, { kind: "note", ...rest });
  const links = (html: string) =>
    [...html.matchAll(/href="#(.*?)"/g)].map(([, target]) => target);

  test("a footnote and its marker link to each other", () => {
    expect(render([marker("It is so.", "*"), note("* Or not.")])).toBe(
      '<p>It is so.<sup><a href="#note-1" id="marker-1">*</a></sup></p>\n' +
        '<p class="note" id="note-1">* Or not. ' +
        '<a href="#marker-1" aria-label="Back to the text">↩</a></p>',
    );
  });
  test("the same number on two pages is two notes", () => {
    const page = [marker("It is so.", "1"), note("1 Or not.")];
    expect(links(render(page, page))).toEqual([
      ...["note-1", "marker-1"],
      ...["note-2", "marker-2"],
    ]);
  });
  test("an index in a formula is not a marker", () => {
    const html = render([marker("The value x", "1"), note("1 Or not.")]);
    expect(links(html)).toEqual([]);
  });
  test("two markers with one number on a page are not linked", () => {
    const page = [marker("One.", "1"), marker("Two.", "1"), note("1 Or not.")];
    expect(links(render(page))).toEqual([]);
  });
  test("endnotes link by chapter, though numbers start again", () => {
    const chapter = ["1", "2", "3"].map((id) => marker("So.", id));
    const notes = ["1", "2", "3"].map((id) => note(`${id}. See.`));
    const html = render(chapter, chapter, notes, notes);
    expect(links(html)).toHaveLength(12);
    expect(html.indexOf('id="marker-4"')).toBeLessThan(
      html.indexOf('id="note-1"'),
    );
  });
  test("when a chapter's notes are lost, the others still find theirs", () => {
    const chapter = (count: number) =>
      Array.from({ length: count }, (_, i) => marker("So.", String(i + 1)));
    const notes = Array.from({ length: 9 }, (_, i) =>
      note(`${String(i + 1)}. See.`),
    );
    const html = render(chapter(4), chapter(9), notes);
    expect(links(html)).toHaveLength(18);
    expect(html.split("\n").slice(0, 4).join("")).not.toContain("href");
  });
  test("a note that continues joins its note, not the open paragraph", () => {
    const html = render(
      [block("It went", starts), note("1 See", starts)],
      [block("on.", ends), note("there.", ends)],
    );
    expect(html).toBe('<p>It went on.</p>\n<p class="note">1 See there.</p>');
  });
});

describe("elements", () => {
  test("title lines do not use up heading levels, and none is skipped", () => {
    const html = render([
      heading("Book", 1),
      heading("Author", 2),
      heading("Chapter 1", 5),
      heading("Part", 6),
      heading("Chapter 2", 5),
      heading("Part", 6),
    ]);
    expect(html.match(/<(h\d|p class="title-line")/g)).toEqual([
      "<h1",
      '<p class="title-line"',
      "<h2",
      "<h3",
      "<h2",
      "<h3",
    ]);
  });
  test("marks emphasis over a line break once, and raised text", () => {
    const styles = [
      { offset: 0, length: 3, italic: true },
      { offset: 4, length: 3, italic: true },
      { offset: 8, length: 1, bold: true },
    ];
    const footnoteRefs = [{ id: "1", offset: 9, length: 1 }];
    const html = render([block("one\ntwo b1", { styles, footnoteRefs })]);
    expect(html).toBe("<p><em>one two</em> <strong>b</strong><sup>1</sup></p>");
  });
  test("headings are not marked bold again", () => {
    const styles = [{ offset: 0, length: 4, bold: true }];
    expect(render([{ ...heading("Book", 1), styles }])).toBe("<h1>Book</h1>");
  });
  test("figures keep their lines, and breaks between scenes show", () => {
    const html = render([
      block("a\nb", { kind: "table" }),
      block("* * *", { kind: "decoration" }),
    ]);
    expect(html).toBe('<pre class="table">a\nb</pre>\n<hr>');
  });
  test("text cannot become markup", () => {
    const html = render([block("<script>&\u0001")]);
    expect(html).toBe("<p>&lt;script&gt;&amp;</p>");
    expect(renderPage('"><b>', "")).not.toContain("<b>");
  });
});

import { describe, expect, test } from "vitest";
import { closeEmptyTags } from "../html-epub/close-empty-tags.ts";
import { isProtected } from "./is-protected.ts";
import { joinChapters } from "./join-chapters.ts";
import { readChapter } from "./read-chapter.ts";
import { readPackage } from "./read-package.ts";
import { styleChapter } from "./style-chapter.ts";

const picture = "data:image/png;base64,AAAA";
const join = (...bodies: readonly string[]) =>
  joinChapters(
    bodies.map((body, index) =>
      readChapter(
        closeEmptyTags(`<html><body>${body}</body></html>`),
        `text/${String(index + 1)}.xhtml`,
        index,
      ),
    ),
    { "images/a b.png": picture },
    "en",
  );
const joinOne = (body: string) =>
  join(body)
    .html.replace(/^<section[^>]*>\n/, "")
    .replace(/\n<\/section>$/, "");

test("the book's own description is read, whatever its prefixes", () => {
  const opf = `<opf:package><opf:metadata><dc:title>A &amp;
    B</dc:title><dc:creator>C</dc:creator><dc:creator>D</dc:creator><dc:language>fr</dc:language></opf:metadata>
    <opf:manifest><opf:item id="b" href="Text/b%20b.xhtml" media-type="application/xhtml+xml"/><opf:item id="a" href="../a.xhtml" media-type="application/xhtml+xml"/></opf:manifest>
    <opf:spine><opf:itemref idref="b"/><opf:itemref idref="a"/><opf:itemref idref="none"/></opf:spine></opf:package>`;
  expect(readPackage(opf, "OEBPS/book.opf")).toMatchObject({
    title: "A & B",
    author: "C, D",
    language: "fr",
    spine: ["OEBPS/Text/b b.xhtml", "a.xhtml"],
  });
});

test("only a book whose text is encrypted is protected", () => {
  const refer = (path: string) =>
    `<EncryptedData><CipherReference URI="${path}"/></EncryptedData>`;
  expect(isProtected(refer("fonts/a.otf"), ["text/1.xhtml"])).toBe(false);
  expect(isProtected(refer("text/1.xhtml"), ["text/1.xhtml"])).toBe(true);
});

describe("links between a book's text files", () => {
  test("go to the right place, also if two files use one identifier", () => {
    const { html } = join(
      '<p id="n">1</p><a href="2.xhtml#n">a</a><a href="#n">b</a><a href="2.xhtml">c</a>',
      '<p id="n">2</p><p id="m">3</p><a href="../text/1.xhtml#n">d</a><a href="#m">e</a>',
    );
    expect(html).toContain('<p id="converted-part-1-n">1</p>');
    expect(html).toContain('<p id="converted-part-2-n">2</p>');
    expect(html).toContain('<p id="m">3</p>');
    expect(html).toContain('<a href="#converted-part-2-n">a</a>');
    expect(html).toContain('<a href="#converted-part-1-n">b</a>');
    expect(html).toContain('<a href="#converted-part-2">c</a>');
    expect(html).toContain('<a href="#converted-part-1-n">d</a>');
    expect(html).toContain('<a href="#m">e</a>');
  });
  test.each([
    ['<a href="missing.xhtml">a</a>', "<a>a</a>"],
    ['<a href="#nowhere">a</a>', '<a href="#converted-part-1">a</a>'],
    ['<a href="javascript:x">a</a>', "<a>a</a>"],
    ['<a href="https://e.org/x">a</a>', '<a href="https://e.org/x">a</a>'],
    [
      '<h2 id="x"><a id="y"/><a id="z"/>H</h2>',
      '<h2 id="x">H</h2><div id="y"></div><div id="z"></div>',
    ],
  ])("%s", (body, expected) => {
    expect(joinOne(body)).toBe(expected);
  });
});

describe("what a page cannot hold as it is", () => {
  test.each([
    ['<p epub:type="x" xml:lang="fr">a</p>', '<p lang="fr">a</p>'],
    ["<m:math><m:mi>x</m:mi></m:math>", "<math><mi>x</mi></math>"],
    ['<p><i/>a<script src="x.js"/></p>', "<p><i></i>a</p>"],
    [
      '<img src="../images/a%20b.png" alt="A"/>',
      `<img src="${picture}" alt="A">`,
    ],
    [
      '<svg><title>Cover</title><image xlink:href="../images/a b.png"/></svg>',
      `<img src="${picture}" alt="Cover">`,
    ],
  ])("%s", (body, expected) => {
    expect(joinOne(body)).toBe(expected);
  });
  test("pictures that are not in the book are counted", () => {
    const body = '<img src="/etc/passwd" alt="A cat"/><img src="http://e/x"/>';
    expect(join(body)).toMatchObject({ missingPictures: 2 });
    expect(joinOne(body)).toBe("A cat");
  });
});

describe("emphasis from a book's styles", () => {
  const css = `
    .i { font-style: italic } .b { font-weight: 700 } .sc { font-variant: small-caps }
    .n, em.n { font-style: normal } h2 { font-weight: normal }
    .q p { font: italic 1em serif } .q > .r { font-style: normal }
    .x { font-style: italic !important } p.x { font-style: normal }
    .i:first-line { font-weight: bold } @media print { p { font-weight: bold } }
    { broken`;
  const style = (body: string) => {
    const page = `<html><head><style>.own{}</style></head><body>${body}</body></html>`;
    const chapter = styleChapter(readChapter(page, "a.xhtml", 0), [css]);
    return joinChapters([chapter], {}, "en")
      .html.replace(/^<section[^>]*>\n/, "")
      .replace(/\n<\/section>$/, "");
  };
  test.each([
    [
      '<p>a <span class="i">b</span></p>',
      '<p>a <span class="i"><i>b</i></span></p>',
    ],
    ['<p class="i b">a<br>b</p>', '<p class="i b"><i><b>a<br>b</b></i></p>'],
    [
      '<p class="sc">a</p>',
      '<p class="sc"><span class="smallcaps">a</span></p>',
    ],
    [
      '<div class="i">a<p>b</p> </div>',
      '<div class="i"><i>a</i><p><i>b</i></p> </div>',
    ],
    [
      '<div class="i"><p class="n">a</p></div>',
      '<div class="i"><p class="n">a</p></div>',
    ],
    ['<p><em class="i">a</em></p>', '<p><em class="i">a</em></p>'],
    [
      '<p><em class="n">a</em></p>',
      '<p><em class="n" style="font-style: normal">a</em></p>',
    ],
    ["<h2>a</h2>", "<h2>a</h2>"],
    [
      '<div class="q"><p>a</p><p class="r">b</p></div>',
      '<div class="q"><p><i>a</i></p><p class="r">b</p></div>',
    ],
    ['<p class="x">a</p>', '<p class="x"><i>a</i></p>'],
    [
      '<p style="font-style: italic">a</p>',
      '<p style="font-style: italic"><i>a</i></p>',
    ],
    [
      '<p class="i"><img alt="" src="data:image/png;base64,AAAA"></p>',
      '<p class="i"><img alt="" src="data:image/png;base64,AAAA"></p>',
    ],
  ])("%s", (body, expected) => {
    expect(style(body)).toBe(expected);
  });
  test("style sheets apply in the order of the page, but not those for print", () => {
    const page = `<html><head><link rel="stylesheet" href="../s/a.css"/><style>p{}</style><link rel="stylesheet" media="print" href="p.css"/></head></html>`;
    expect(readChapter(page, "t/a.xhtml", 0).sheets).toEqual([
      { css: "", path: "s/a.css" },
      { css: "p{}", path: "" },
    ]);
  });
});

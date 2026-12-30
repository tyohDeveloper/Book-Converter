import { describe, expect, test } from "vitest";
import { chooseSplitLevel } from "./choose-split-level.ts";
import { closeEmptyTags } from "./close-empty-tags.ts";
import { prepareBook } from "./prepare-book.ts";

const blank = { title: "", author: "", language: "" };
const clean = (body: string) =>
  prepareBook(body, blank, "File").html.replace(
    /^.*?utf-8">(?:<h1[^>]*>File<\/h1>)?/,
    "",
  );
const picture = "data:image/png;base64,AAAA";

describe("what an EPUB cannot hold", () => {
  test.each([
    ["<p>a</p><main><p>b</p></main><p>c</p>", "<p>a</p><p>b</p><p>c</p>"],
    ["<p>a<script>b</script><style>c</style></p>", "<p>a</p>"],
    ['<p onclick="x()">a</p>', "<p>a</p>"],
    ['<iframe src="/etc/passwd"></iframe><p>a</p>', "<p>a</p>"],
    ['<p style="background: url(http://e/x)">a</p>', "<p>a</p>"],
    ['<a href="javascript:x">a</a>', "<a>a</a>"],
    ['<a href="other.html">a</a>', "<a>a</a>"],
    ['<a href="http://a b/">a</a>', "<a>a</a>"],
    ['<a href="#nowhere">a</a>', "<a>a</a>"],
    [
      '<svg><image xlink:href="http://e/x"/></svg>',
      "<svg><image></image></svg>",
    ],
  ])("%s", (html, expected) => {
    expect(clean(html)).toBe(expected);
  });
  test("a picture outside the file leaves its description", () => {
    const html = `<p><img src="/etc/passwd" alt="A cat"><img src="data:image/x-emf,A"><img src="${picture}"></p>`;
    expect(clean(html)).toBe(`<p>A cat<img src="${picture}"></p>`);
    expect(prepareBook(html, blank, "").missingPictures).toBe(2);
  });
});

test("links to places in the page stay, by name or identifier", () => {
  const html =
    '<a name="a">x</a><div id="b">y</div><a href="#a">1</a><a href="#b">2</a>';
  expect(clean(html)).toBe(html.replace("name=", "id="));
});

test("headings suit a table of contents", () => {
  expect(clean('<h2><a id="c1"></a>One</h2><a href="#c1">1</a>')).toBe(
    '<h2 id="c1">One</h2><a href="#c1">1</a>',
  );
  expect(clean(`<h2><img src="${picture}"></h2>`)).toBe(
    `<div><img src="${picture}"></div>`,
  );
});

test("details come from the user, then the page, then a default", () => {
  const page = '<html lang="fr"><title> Le\n livre </title><p>a</p></html>';
  const given = { title: "Mine", author: "Me", language: "de" };
  expect(prepareBook(page, given, "File").details).toEqual(given);
  expect(prepareBook(page, blank, "File").details).toEqual({
    title: "Le livre",
    author: "",
    language: "fr",
  });
  const bare = prepareBook('<html lang="_"><p>a</p></html>', blank, "File");
  expect(bare.details).toEqual({ title: "File", author: "", language: "en" });
});

test("a page that does not start with its heading gets the title", () => {
  const start = (body: string) =>
    prepareBook(body, { ...blank, title: "A & B" }, "").html;
  expect(start("<p>a</p>")).toMatch(/<h1[^>]*>A &amp; B<\/h1><p>/);
  expect(start("<main>\n<h1>B</h1></main>")).not.toContain("A &amp; B");
});

describe("where chapters start", () => {
  const words = (count: number) => `<p>${"word ".repeat(count)}</p>`;
  test.each([
    ["no headings", "<p>a</p>", 1],
    ["chapters", "<h1>1</h1><h2>a</h2><h2>b</h2><h1>2</h1>", 1],
    ["a title over chapters", "<h1>T</h1><h2>1</h2><h2>2</h2>", 2],
    [
      "long parts",
      `<h1>I</h1><h2>1</h2>${words(15_000)}<h2>2</h2>${words(15_000)}<h1>II</h1>`,
      2,
    ],
    ["long chapters", `<h1>1</h1>${words(30_000)}<h1>2</h1>`, 1],
  ])("%s", (_case, html, expected) => {
    expect(chooseSplitLevel(html)).toBe(expected);
  });
});

test("XHTML's empty tags are closed, and void ones left alone", () => {
  expect(closeEmptyTags('<a id="x>y"/>b<br/><img src="c"/>')).toBe(
    '<a id="x>y"></a>b<br/><img src="c"/>',
  );
});

test("a heading keeps no empty parts, but every link target in them", () => {
  const html = '<a href="#p">a</a><h2><b id="n"><i id="p"></i></b> A<br>B</h2>';
  expect(clean(html)).toBe(
    '<a href="#p">a</a><h2 id="n"> A<br>B</h2><div id="p"></div>',
  );
});

describe("what pandoc needs to keep chapters and links", () => {
  test.each([
    [
      "chapters stand outside the sections around them",
      '<section lang="fr"><div><h2>A</h2><p lang="de">b</p></div></section><div><p>c</p></div>',
      '<h2 lang="fr">A</h2><p lang="de">b</p><div><p>c</p></div>',
    ],
    [
      "a link to a section leads into its chapter",
      '<a href="#s">a</a><section id="s"><h2>A</h2></section><section id="t"><h2 id="u">B</h2></section>',
      '<a href="#s">a</a><h2 id="s">A</h2><h2 id="u">B</h2><div id="t"></div>',
    ],
    [
      "a link to a paragraph, list or note works",
      '<a href="#p">a</a><a href="#l">b</a><p id="p">A</p><ul id="l"></ul><p id="q">B</p>',
      '<a href="#p">a</a><a href="#l">b</a><p><span id="p"></span>A</p><div id="l"><ul></ul></div><p id="q">B</p>',
    ],
  ])("%s", (_name, html, expected) => {
    expect(clean(html)).toBe(expected);
  });
});

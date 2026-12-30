import { expect, test } from "vitest";
import { evenRows } from "./even-rows.ts";
import { exposeText } from "./expose-text.ts";
import { hasContent } from "./has-content.ts";
import { readProperties } from "./read-properties.ts";
import { removeUnsafeLinks } from "./remove-unsafe-links.ts";
import { useTransitionalNames } from "./use-transitional-names.ts";

test.each([
  "#note",
  "https://example.org/a?b=1&amp;c=2",
  "HTTP://example.org",
  "mailto:a@example.org",
])("keeps a link to %s", (address) => {
  const html = `<a href="${address}" class="x">y</a>`;
  expect(removeUnsafeLinks(html)).toBe(html);
});

test.each([
  "javascript:alert(1)",
  "java&#10;script:alert(1)",
  " JavaScript:alert(1)",
  "data:text/html,x",
  "file:///etc/passwd",
  "other.docx",
])("removes the address %j and keeps the text", (address) => {
  const html = `<a\nhref="${address}" class="x">y</a>`;
  expect(removeUnsafeLinks(html)).toBe('<a class="x">y</a>');
});

test("leaves text that looks like an address alone", () => {
  const html = '<p>Write href="javascript:x" here.</p>';
  expect(removeUnsafeLinks(html)).toBe(html);
});

test.each([
  ["<p>a</p>", true],
  ['<p><img src="data:," /></p>', true],
  ["<math></math>", true],
  ["<p> \n</p>", false],
])("%j has content: %j", (html, expected) => {
  expect(hasContent(html)).toBe(expected);
});

const box = (content: string) => `<w:txbxContent>${content}</w:txbxContent>`;

test("puts a text box after its paragraph, once", () => {
  const inside = '<w:p w:x="1"><w:t>in</w:t></w:p>';
  const both = `<mc:Choice>${box(inside)}</mc:Choice><mc:Fallback>${box(inside)}</mc:Fallback>`;
  expect(exposeText(`<w:p><w:t>a</w:t>${both}<w:t>b</w:t></w:p><w:p/>`)).toBe(
    `<w:p><w:t>a</w:t><mc:Choice></mc:Choice><mc:Fallback></mc:Fallback><w:t>b</w:t></w:p>${inside}<w:p/>`,
  );
});

test("keeps an old text box, and one inside another", () => {
  const inner = "<w:p>inner</w:p>";
  const outer = `<w:p>outer${box(inner)}</w:p>`;
  expect(exposeText(`<w:p>${box(outer)}</w:p>`)).toBe(
    `<w:p></w:p><w:p>outer</w:p>${inner}`,
  );
});

test("writes a reading after its text, and unwraps text direction", () => {
  const run = (text: string) => `<w:r><w:t>${text}</w:t></w:r>`;
  const ruby = `<w:r><w:ruby><w:rubyPr/><w:rt>${run("かんじ")}</w:rt><w:rubyBase>${run("漢字")}</w:rubyBase></w:ruby></w:r>`;
  const text = exposeText(`<w:p>${ruby}<w:bdo>${run("x")}</w:bdo></w:p>`);
  expect(text.replace(/<[^>]*>/g, "")).toBe("漢字 (かんじ)x");
  expect(text).not.toMatch(/<w:r>(?:(?!<\/w:r>).)*<w:r>/);
});

test("unwraps simple fields and custom XML", () => {
  const xml =
    '<w:customXml w:element="x"><w:p>Figure <w:fldSimple w:instr="IF a > b"><w:r>1</w:r></w:fldSimple></w:p></w:customXml>';
  expect(exposeText(xml)).toBe("<w:p>Figure <w:r>1</w:r></w:p>");
});

test.each([
  '<?xml version="1.0"?><w:pPr><w:p2/></w:pPr>text &lt;w:p&gt;',
  "<!-- it's <w:p> --><a><![CDATA[<w:p>]]></a>",
  "</w:p></w:txbxContent>",
])("does not lose or invent anything in %j", (xml) => {
  expect(exposeText(xml)).toBe(xml.replace("</w:txbxContent>", ""));
});

test("changes strict names in attributes only", () => {
  const strict = "http://purl.oclc.org/ooxml/wordprocessingml/main";
  expect(useTransitionalNames(`<a x="${strict}">${strict}</a>`)).toBe(
    `<a x="http://schemas.openxmlformats.org/wordprocessingml/2006/main">${strict}</a>`,
  );
});

const cell = (text: string, properties = "") =>
  `<w:tc><w:tcPr>${properties}</w:tcPr><w:p>${text}</w:p></w:tc>`;
const row = (cells: string, properties = "") =>
  `<w:tr>${properties}${cells}</w:tr>`;
const table = (columns: number, rows: string) =>
  `<w:tbl><w:tblGrid>${'<w:gridCol w:w="1000"/>'.repeat(columns)}</w:tblGrid>${rows}</w:tbl>`;
/** Shows each row as its cells' texts, with a bar after each. */
const outline = (xml: string) =>
  xml
    .replace(/<\/w:tc>/g, "|")
    .replace(/<\/w:tr>/g, "/")
    .replace(/<[^>]*>/g, "");
const span = '<w:gridSpan w:val="2"/>';

test.each([
  ["short first row", row(cell("a")) + row(cell("1") + cell("2")), "a||/1|2|/"],
  [
    "gap before a row",
    row(cell("a"), '<w:gridBefore w:val="1"/>') + row(cell("1") + cell("2")),
    "|a|/1|2|/",
  ],
  [
    "span, whatever it was before a tracked change",
    row(cell("a", `${span}<w:tcPrChange>${span}${span}</w:tcPrChange>`)) +
      row(cell("1") + cell("2")),
    "a|/1|2|/",
  ],
  [
    "table inside a cell",
    row(cell("a")) + row(cell(table(2, row(cell("x")))) + cell("2")),
    "a||/x|/|2|/",
  ],
])("a table keeps its cells with a %s", (_case, rows, expected) => {
  expect(outline(evenRows(table(2, rows)))).toBe(expected);
});

test("a table declares every column it uses", () => {
  const wide = row(cell("1") + cell("2"));
  expect(evenRows(table(1, wide))).toBe(table(2, wide));
  expect(evenRows(`<w:tbl>${wide}</w:tbl>`)).toBe(table(2, wide));
  expect(evenRows(`<w:tbl><w:tblGrid/>${wide}</w:tbl>`)).toBe(table(2, wide));
  const huge = row(cell("1", '<w:gridSpan w:val="999999999"/>'));
  expect(evenRows(table(1, huge))).toBe(table(63, huge));
});

test("reads properties, with the language from the styles if need be", () => {
  const core =
    '<dc:title xml:lang="x"> A &#38;\n&lt;B&gt; &#x41; &no; </dc:title><dc:creator/>';
  const styles =
    '<w:docDefaults><w:rPr><w:lang w:eastAsia="ja-JP" w:val="de-DE"/></w:rPr></w:docDefaults>';
  expect(readProperties(core, styles)).toEqual({
    title: "A & <B> A &no;",
    author: "",
    language: "de-DE",
  });
  const own = "<dc:language>fr</dc:language>";
  expect(readProperties(own, styles).language).toBe("fr");
  expect(readProperties("", "")).toEqual({
    title: "",
    author: "",
    language: "",
  });
});

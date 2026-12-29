import { expect, test } from "vitest";
import { hasContent } from "./has-content.ts";
import { removeUnsafeLinks } from "./remove-unsafe-links.ts";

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

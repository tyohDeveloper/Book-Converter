import { parse, serialize, type DefaultTreeAdapterTypes as Tree } from "parse5";
import type { z } from "zod";
import { escapeHtml } from "../pdf-html/escape-html.ts";
import { chooseSplitLevel } from "./choose-split-level.ts";
import { cleanNodes } from "./clean-nodes.ts";
import type { epubDetailsSchema } from "./epub-details-schema.ts";
import { listElements } from "./list-elements.ts";
import { needsTitle } from "./needs-title.ts";
import { readText } from "./read-text.ts";
import { removeDeadLinks } from "./remove-dead-links.ts";

type Details = z.infer<typeof epubDetailsSchema>;
type Book = Readonly<{
  html: string;
  details: Details;
  splitLevel: number;
  missingPictures: number;
}>;

const count = (elements: readonly Tree.Element[], tag: string) =>
  elements.filter(({ tagName }) => tagName === tag).length;

function completeDetails(
  given: Details,
  elements: readonly Tree.Element[],
  fileName: string,
): Details {
  const find = (tag: string) => elements.find(({ tagName }) => tagName === tag);
  const attribute = (tag: string) =>
    find(tag)?.attrs.find(({ name }) => name === "lang")?.value ?? "";
  const written = readText(find("title")?.childNodes ?? []);
  const title = written.replace(/\s+/g, " ").trim();
  const language = [given.language, attribute("html"), "en"].find((tag) =>
    /^[a-z]{2,3}(?:-[a-z\d]{2,8})*$/i.test(tag),
  );
  return {
    title: given.title || title || fileName,
    author: given.author,
    language: language ?? "en",
  };
}

/**
 * Pandoc puts the title above a page that does not start with a heading, but its
 * identifier can be one that the page uses, and then links go to the wrong place.
 */
const writeTitle = (title: string) =>
  `<h1 class="unnumbered" id="converted-book-title">${escapeHtml(title)}</h1>`;

/** Reads a page and prepares it for pandoc, which writes the EPUB. */
export function prepareBook(
  page: string,
  given: Details,
  fileName: string,
): Book {
  const all = listElements(parse(page).childNodes);
  const body = all.find(({ tagName }) => tagName === "body");
  const nodes = removeDeadLinks(cleanNodes(body?.childNodes ?? []));
  const elements = listElements(nodes);
  const root = { nodeName: "#document-fragment", childNodes: nodes } as const;
  const html = serialize(root);
  const details = completeDetails(given, all, fileName);
  const start = needsTitle(nodes) ? writeTitle(details.title) : "";
  return {
    html: `<!doctype html><meta charset="utf-8">${start}${html}`,
    details,
    splitLevel: chooseSplitLevel(html),
    missingPictures: count(all, "img") - count(elements, "img"),
  };
}

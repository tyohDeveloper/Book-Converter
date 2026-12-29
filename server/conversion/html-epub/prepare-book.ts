import { parse, serialize, type DefaultTreeAdapterTypes as Tree } from "parse5";
import type { z } from "zod";
import { chooseSplitLevel } from "./choose-split-level.ts";
import { cleanNodes } from "./clean-nodes.ts";
import type { epubDetailsSchema } from "./epub-details-schema.ts";
import { listElements } from "./list-elements.ts";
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
  return {
    html: `<!doctype html><meta charset="utf-8">${html}`,
    details: completeDetails(given, all, fileName),
    splitLevel: chooseSplitLevel(html),
    missingPictures: count(all, "img") - count(elements, "img"),
  };
}

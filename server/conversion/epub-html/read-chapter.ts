import { parse, type DefaultTreeAdapterTypes as Tree } from "parse5";
import { closeEmptyTags } from "../html-epub/close-empty-tags.ts";
import { listElements } from "../html-epub/list-elements.ts";
import { readAttribute } from "./read-attribute.ts";

export type Chapter = Readonly<{
  path: string;
  /** Unique in the book. */
  sectionId: string;
  bodyId: string;
  language: string;
  nodes: readonly Tree.ChildNode[];
}>;

/** Drawings and formulas may carry a prefix, as in m:math, which HTML lacks. */
const dropPrefixes = (page: string) =>
  page.replace(/<(\/?)(?:m|mml|math|svg|xhtml|html|h):/g, "<$1");

const readLanguage = (element: Tree.Element | undefined) =>
  element
    ? readAttribute(element, "lang") || readAttribute(element, "xml:lang")
    : "";

/** Reads one text file of a book. */
export function readChapter(
  page: string,
  path: string,
  index: number,
): Chapter {
  const elements = listElements(
    parse(dropPrefixes(closeEmptyTags(page))).childNodes,
  );
  const html = elements.find(({ tagName }) => tagName === "html");
  const body = elements.find(({ tagName }) => tagName === "body");
  return {
    path,
    sectionId: `converted-part-${String(index + 1)}`,
    bodyId: body ? readAttribute(body, "id") : "",
    language: readLanguage(body) || readLanguage(html),
    nodes: body?.childNodes ?? [],
  };
}

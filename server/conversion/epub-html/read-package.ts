import { parse, type DefaultTreeAdapterTypes as Tree } from "parse5";
import { closeEmptyTags } from "../html-epub/close-empty-tags.ts";
import { listElements } from "../html-epub/list-elements.ts";
import { readText } from "../html-epub/read-text.ts";
import { readAttribute } from "./read-attribute.ts";
import { resolveAddress } from "./resolve-address.ts";

type Package = Readonly<{
  title: string;
  author: string;
  language: string;
  /** Media types by path. */
  types: Readonly<Record<string, string>>;
  /** The paths of the text files, in reading order. */
  spine: readonly string[];
}>;

const readValue = (element: Tree.Element) =>
  readText(element.childNodes).replace(/\s+/g, " ").trim();

/** Reads the file in which an EPUB describes itself. */
export function readPackage(opf: string, opfPath: string): Package {
  const elements = listElements(parse(closeEmptyTags(opf)).childNodes);
  // The names may carry any prefix, as in opf:item.
  const find = (name: string) =>
    elements.filter(({ tagName }) => tagName.replace(/^.*:/, "") === name);
  const items = find("item").map((item) => {
    const place = resolveAddress(readAttribute(item, "href"), opfPath);
    const type = readAttribute(item, "media-type").toLowerCase();
    return { id: readAttribute(item, "id"), path: place?.path ?? "", type };
  });
  const paths = Object.fromEntries(items.map(({ id, path }) => [id, path]));
  return {
    title: find("title").map(readValue).find(Boolean) ?? "",
    author: find("creator").map(readValue).filter(Boolean).join(", "),
    language: find("language").map(readValue).find(Boolean) ?? "",
    types: Object.fromEntries(items.map(({ path, type }) => [path, type])),
    spine: find("itemref")
      .map((item) => paths[readAttribute(item, "idref")] ?? "")
      .filter(Boolean),
  };
}

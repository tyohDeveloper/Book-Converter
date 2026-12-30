import type { DefaultTreeAdapterTypes as Tree } from "parse5";
import { readText } from "../html-epub/read-text.ts";
import { readAttribute } from "./read-attribute.ts";
import { resolveAddress } from "./resolve-address.ts";

/** A style sheet: its text if it is in the page, or else its path. */
export type Sheet = Readonly<{ css: string; path: string }>;

/** Finds the style sheets of a text file, in the order in which they apply. */
export function listSheets(
  elements: readonly Tree.Element[],
  from: string,
): readonly Sheet[] {
  return elements.flatMap((element) => {
    const media = readAttribute(element, "media");
    if (media !== "" && !/\b(?:all|screen)\b/.test(media)) return [];
    if (element.tagName === "style")
      return [{ css: readText(element.childNodes), path: "" }];
    const isSheet =
      readAttribute(element, "rel").toLowerCase() === "stylesheet";
    const place = resolveAddress(readAttribute(element, "href"), from);
    return isSheet && place ? [{ css: "", path: place.path }] : [];
  });
}

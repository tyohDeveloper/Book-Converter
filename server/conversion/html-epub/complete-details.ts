import type { DefaultTreeAdapterTypes as Tree } from "parse5";
import type { z } from "zod";
import type { epubDetailsSchema } from "./epub-details-schema.ts";
import { readText } from "./read-text.ts";

type Details = z.infer<typeof epubDetailsSchema>;

const readAttribute = (element: Tree.Element | undefined, wanted: string) =>
  element?.attrs.find(({ name }) => name === wanted)?.value.trim() ?? "";
const isLanguage = (tag: string) => /^[a-z]{2,3}(?:-[a-z\d]{2,8})*$/i.test(tag);
const isAuthor = (element: Tree.Element) =>
  element.tagName === "meta" &&
  /^(?:author|dc\.creator)$/i.test(readAttribute(element, "name"));

/** Fills in what the user left empty from the page itself. */
export function completeDetails(
  given: Details,
  elements: readonly Tree.Element[],
  fileName: string,
): Details {
  const find = (tag: string) => elements.find(({ tagName }) => tagName === tag);
  const written = readText(find("title")?.childNodes ?? []);
  const title = written.replace(/\s+/g, " ").trim();
  const author = readAttribute(elements.find(isAuthor), "content");
  const languages = [given.language, readAttribute(find("html"), "lang")];
  return {
    title: given.title || title || fileName,
    author: given.author || author,
    language: languages.find(isLanguage) ?? "en",
  };
}

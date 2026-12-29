import { serialize, type DefaultTreeAdapterTypes as Tree } from "parse5";
import { escapeHtml } from "../pdf-html/escape-html.ts";
import type { Chapter } from "./read-chapter.ts";

/** Writes one file of a book as a section, which links to it lead to. */
export function renderSection(
  { sectionId, language }: Chapter,
  nodes: Tree.ChildNode[],
  bookLanguage: string,
): string {
  const root = { nodeName: "#document-fragment", childNodes: nodes } as const;
  const isOther = language !== "" && language !== bookLanguage;
  const lang = isOther ? ` lang="${escapeHtml(language)}"` : "";
  return `<section id="${sectionId}"${lang}>\n${serialize(root).trim()}\n</section>`;
}

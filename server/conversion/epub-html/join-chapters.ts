import { serialize, type DefaultTreeAdapterTypes as Tree } from "parse5";
import { cleanNodes } from "../html-epub/clean-nodes.ts";
import { listElements } from "../html-epub/list-elements.ts";
import { escapeHtml } from "../pdf-html/escape-html.ts";
import { moveNodes } from "./move-nodes.ts";
import { nameTargets } from "./name-targets.ts";
import type { Chapter } from "./read-chapter.ts";

type Joined = Readonly<{ html: string; missingPictures: number }>;

const countPictures = (nodes: readonly Tree.ChildNode[]) =>
  listElements(nodes).filter(({ tagName }) => tagName === "img").length;

function renderSection(
  { sectionId, language }: Chapter,
  nodes: Tree.ChildNode[],
  bookLanguage: string,
): string {
  const root = { nodeName: "#document-fragment", childNodes: nodes } as const;
  const isOther = language !== "" && language !== bookLanguage;
  const lang = isOther ? ` lang="${escapeHtml(language)}"` : "";
  return `<section id="${sectionId}"${lang}>\n${serialize(root).trim()}\n</section>`;
}

/** Puts the text files of a book into one page, each in a section. */
export function joinChapters(
  chapters: readonly Chapter[],
  pictures: Readonly<Record<string, string>>,
  language: string,
): Joined {
  const targets = nameTargets(chapters);
  const parts = chapters.map((chapter) => {
    const source = { path: chapter.path, targets, pictures };
    const moved = moveNodes(chapter.nodes, source);
    const nodes = cleanNodes(moved);
    return {
      html: renderSection(chapter, nodes, language),
      missingPictures: countPictures(moved) - countPictures(nodes),
    };
  });
  return {
    html: parts.map(({ html }) => html).join("\n"),
    missingPictures: parts.reduce((sum, part) => sum + part.missingPictures, 0),
  };
}

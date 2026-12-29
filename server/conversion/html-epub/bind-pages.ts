import { parse } from "parse5";
import { moveNodes } from "../epub-html/move-nodes.ts";
import { nameTargets } from "../epub-html/name-targets.ts";
import { readChapter, type Chapter } from "../epub-html/read-chapter.ts";
import { renderSection } from "../epub-html/render-section.ts";
import { escapeHtml } from "../pdf-html/escape-html.ts";
import { completeDetails } from "./complete-details.ts";
import { listElements } from "./list-elements.ts";

type Page = Readonly<{ name: string; html: string }>;

const blank = { title: "", author: "", language: "" };
const dropExtension = (name: string) => name.replace(/\.x?html?$/i, "");
const readDetails = ({ name, html }: Page) =>
  completeDetails(
    blank,
    listElements(parse(html).childNodes),
    dropExtension(name),
  );

/** Every file starts a chapter, so one without a heading gets its title. */
function writeStart(page: Page, { nodes }: Chapter): string {
  const hasHeading = listElements(nodes).some(({ tagName }) =>
    /^h[1-3]$/.test(tagName),
  );
  return hasHeading ? "" : `<h1>${escapeHtml(readDetails(page).title)}</h1>\n`;
}

/**
 * Puts several pages into one, in the given order. Links from one to another by
 * file name go to its place in the page. The first page gives the title, the
 * author and the language.
 */
export function bindPages(pages: readonly Page[]): string {
  const [first = { name: "", html: "" }] = pages;
  const names = pages.map(({ name }) => name);
  const chapters = pages.map(({ name, html }, index) => {
    const isRepeated = names.indexOf(name) !== index;
    const path = isRepeated ? `${String(index)}/${name}` : name;
    return readChapter(html, path, index);
  });
  const targets = nameTargets(chapters);
  const { title, author, language } = readDetails(first);
  const sections = chapters.map((chapter, index) => {
    const source = { path: chapter.path, targets, pictures: {} };
    const nodes = moveNodes(chapter.nodes, source);
    const start = writeStart(pages[index] ?? first, chapter);
    return start + renderSection(chapter, nodes, language);
  });
  return `<html lang="${language}"><meta name="author" content="${escapeHtml(author)}"><title>${escapeHtml(title)}</title><body>${sections.join("\n")}</body></html>`;
}

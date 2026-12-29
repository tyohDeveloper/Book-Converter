import { findCompounds } from "./find-compounds.ts";
import { joinBlocks } from "./join-blocks.ts";
import { linkNotes } from "./link-notes.ts";
import { measureFullLine } from "./measure-full-line.ts";
import type { PdfBlock, PdfDocument } from "./pdf-document-schema.ts";
import { planHeadings } from "./plan-headings.ts";
import { renderInline } from "./render-inline.ts";
import { renderPicture } from "./render-picture.ts";
import { splitBlock } from "./split-block.ts";

/** Running headers and the like. */
const omitted: readonly PdfBlock["kind"][] = [
  "header",
  "footer",
  "page-number",
  "margin",
  "other",
];

function renderNote(text: string, link: string | undefined): string {
  if (link === undefined) return `<p class="note">${text}</p>`;
  const back = `<a href="#marker-${link}" aria-label="Back to the text">↩</a>`;
  return `<p class="note" id="note-${link}">${text} ${back}</p>`;
}

function renderBlock(block: PdfBlock, compounds: ReadonlySet<string>): string {
  if (block.picture) return renderPicture(block.text, block.picture);
  switch (block.kind) {
    case "decoration":
      return "<hr>";
    case "table":
    case "formula": {
      const text = renderInline(block, { compounds, keepsLines: true });
      return `<pre class="${block.kind}">${text}</pre>`;
    }
    case "note":
      return renderNote(renderInline(block, { compounds }), block.link);
    default:
      return `<p>${renderInline(block, { compounds })}</p>`;
  }
}

/** Writes the document's content as HTML elements, one on each line. */
export function renderBlocks({ pages }: PdfDocument): string {
  const all = linkNotes(pages).flatMap(({ blocks }) => blocks);
  const compounds = findCompounds(all.map(({ text }) => text));
  const joined = joinBlocks(all.filter(({ kind }) => !omitted.includes(kind)));
  const fullLine = measureFullLine(joined);
  const blocks = joined.flatMap((block) => {
    if (block.kind === "body") return splitBlock(block, fullLine);
    // The reader can take a table of contents for notes.
    return block.kind === "note" ? splitBlock(block, 0) : [block];
  });
  const levels = planHeadings(blocks).values();
  const elements = blocks.map((block) => {
    if (block.kind !== "heading") return renderBlock(block, compounds);
    const level = levels.next().value ?? null;
    const text = renderInline(block, { compounds, isHeading: true });
    if (level === null) return `<p class="title-line">${text}</p>`;
    return `<h${String(level)}>${text}</h${String(level)}>`;
  });
  return elements.join("\n");
}

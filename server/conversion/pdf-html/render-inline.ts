import { escapeHtml } from "./escape-html.ts";
import { joinLines } from "./join-lines.ts";
import type { PdfBlock } from "./pdf-document-schema.ts";

type Options = Readonly<{
  compounds: ReadonlySet<string>;
  /** Headings are bold already, and formulas keep their lines. */
  isHeading?: boolean;
  keepsLines?: boolean;
}>;

type Span = Readonly<{
  start: number;
  end: number;
  open: string;
  close: string;
}>;

const toElements = (tags: readonly string[]) => ({
  open: tags.map((tag) => `<${tag}>`).join(""),
  close: tags
    .map((tag) => `</${tag}>`)
    .reverse()
    .join(""),
});

function toMarker(link: string | undefined) {
  if (link === undefined) return toElements(["sup"]);
  const target = `href="#note-${link}" id="marker-${link}"`;
  return { open: `<sup><a ${target}>`, close: "</a></sup>" };
}

function toSpans(block: PdfBlock, isHeading: boolean): readonly Span[] {
  const styled = block.styles.map(({ offset, length, ...style }) => {
    const bold = style.bold && !isHeading ? ["strong"] : [];
    const italic = style.italic ? ["em"] : [];
    const tags = [...bold, ...italic, ...(style.script ? [style.script] : [])];
    return { start: offset, end: offset + length, ...toElements(tags) };
  });
  const markers = block.footnoteRefs.map(({ offset, length, link }) => {
    return { start: offset, end: offset + length, ...toMarker(link) };
  });
  return [...markers, ...styled].filter(({ open }) => open !== "");
}

/** Cuts a piece of text wherever a span starts or ends inside it. */
function renderPiece(
  { offset, text }: Readonly<{ offset: number; text: string }>,
  spans: readonly Span[],
): string {
  const last = offset + text.length;
  const inside = spans
    .flatMap(({ start, end }) => [start, end])
    .filter((at) => at > offset && at < last);
  const edges = [offset, ...inside].sort((a, b) => a - b);
  const runs = edges.map((from, index) => {
    const run = text.slice(from - offset, (edges[index + 1] ?? last) - offset);
    const span = spans.find(({ start, end }) => start <= from && from < end);
    if (run === "" || !span) return escapeHtml(run);
    return span.open + escapeHtml(run) + span.close;
  });
  return runs.join("");
}

/** Writes a block's text as HTML, with its emphasis and note markers. */
export function renderInline(block: PdfBlock, options: Options): string {
  const { compounds, isHeading = false, keepsLines = false } = options;
  const spans = toSpans(block, isHeading);
  const pieces = keepsLines
    ? [{ offset: 0, text: block.text }]
    : joinLines(block.text, compounds);
  // Emphasis that runs over a line break is one emphasis, and the reader sets
  // a space before a marker that the book does not have.
  return pieces
    .map((piece) => renderPiece(piece, spans))
    .join("")
    .replace(/<\/(em|strong)>( ?)<\1>/g, "$2")
    .replace(/ +(<sup><a )/g, "$1");
}

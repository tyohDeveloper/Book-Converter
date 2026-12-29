import { escapeHtml } from "./escape-html.ts";
import { joinLines } from "./join-lines.ts";
import type { PdfBlock } from "./pdf-document-schema.ts";

type Options = Readonly<{
  compounds: ReadonlySet<string>;
  /** Headings are bold already, and formulas keep their lines. */
  isHeading?: boolean;
  keepsLines?: boolean;
}>;

type Span = Readonly<{ start: number; end: number; tags: readonly string[] }>;

function toSpans(block: PdfBlock, isHeading: boolean): readonly Span[] {
  const styled = block.styles.map(({ offset, length, ...style }) => {
    const bold = style.bold && !isHeading ? ["strong"] : [];
    const italic = style.italic ? ["em"] : [];
    const tags = [...bold, ...italic, ...(style.script ? [style.script] : [])];
    return { start: offset, end: offset + length, tags };
  });
  const references = block.footnoteRefs.map(({ offset, length }) => {
    return { start: offset, end: offset + length, tags: ["sup"] };
  });
  return [...styled, ...references].filter(({ tags }) => tags.length > 0);
}

function wrap(text: string, tags: readonly string[]): string {
  const open = tags.map((tag) => `<${tag}>`).join("");
  const close = tags.map((tag) => `</${tag}>`).reverse();
  return open + escapeHtml(text) + close.join("");
}

/** Writes a block's text as HTML, with its emphasis and raised text. */
export function renderInline(block: PdfBlock, options: Options): string {
  const { compounds, isHeading = false, keepsLines = false } = options;
  const spans = toSpans(block, isHeading);
  const pieces = keepsLines
    ? [{ offset: 0, text: block.text }]
    : joinLines(block.text, compounds);
  const cuts = spans.flatMap(({ start, end }) => [start, end]);
  const runs = pieces.flatMap(({ offset, text }) => {
    const inside = cuts.filter(
      (at) => at > offset && at < offset + text.length,
    );
    const edges = [offset, ...inside].sort((a, b) => a - b);
    return edges.map((from, index) => {
      const to = edges[index + 1] ?? offset + text.length;
      const span = spans.find(({ start, end }) => start <= from && from < end);
      const run = text.slice(from - offset, to - offset);
      return run === "" ? "" : wrap(run, span?.tags ?? []);
    });
  });
  // Emphasis that runs over a line break is one emphasis.
  return runs.join("").replace(/<\/(em|strong)>( ?)<\1>/g, "$2");
}

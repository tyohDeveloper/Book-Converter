import { escapeHtml } from "./escape-html.ts";
import type { PdfBlock } from "./pdf-document-schema.ts";

/** CSS pixels in a point. */
const pixelsPerPoint = 96 / 72;

const toPixels = (points: number) =>
  String(Math.max(1, Math.round(points * pixelsPerPoint)));

/** An image that is part of the page. Text drawn in it becomes its description. */
export function renderPicture(
  text: string,
  { png, width, height }: NonNullable<PdfBlock["picture"]>,
): string {
  const labels = text.replace(/\s+/g, " ").trim();
  const description =
    labels === ""
      ? "Picture without a description"
      : `Picture with the text: ${labels}`;
  const size = `width="${toPixels(width)}" height="${toPixels(height)}"`;
  const source = `data:image/png;base64,${png}`;
  return `<figure><img src="${source}" ${size} alt="${escapeHtml(description)}"></figure>`;
}

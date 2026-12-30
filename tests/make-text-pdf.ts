type Line = Readonly<{ text: string; x: number; y: number; size?: number }>;

const escape = (text: string) => text.replace(/[\\()]/g, "\\$&");

/**
 * A PDF with lines of text in Times, each placed from the bottom left.
 * `drawing` holds PDF drawing commands for the first page.
 */
export function makeTextPdf(
  pages: readonly (readonly Line[])[],
  drawing = "",
): Buffer {
  const streams = pages.map(
    (lines, index) =>
      (index === 0 ? `${drawing}\n` : "") +
      lines
        .map(({ text, x, y, size = 10 }) => {
          const place = `1 0 0 1 ${String(x)} ${String(y)} Tm`;
          return `BT /F ${String(size)} Tf ${place} (${escape(text)}) Tj ET`;
        })
        .join("\n"),
  );
  const kids = pages.map((_, index) => `${String(index * 2 + 4)} 0 R`);
  const objects = [
    "<</Type/Catalog/Pages 2 0 R>>",
    `<</Type/Pages/Kids[${kids.join(" ")}]/Count ${String(pages.length)}>>`,
    "<</Type/Font/Subtype/Type1/BaseFont/Times-Roman/Encoding/WinAnsiEncoding>>",
    ...streams.flatMap((stream, index) => [
      `<</Type/Page/Parent 2 0 R/MediaBox[0 0 360 500]/Resources<</Font<</F 3 0 R>>>>/Contents ${String(index * 2 + 5)} 0 R>>`,
      `<</Length ${String(stream.length)}>>stream\n${stream}\nendstream`,
    ]),
  ];
  let body = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = body.length;
    body += `${String(index + 1)} 0 obj${object}endobj\n`;
    return `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  const size = String(objects.length + 1);
  const table = `xref\n0 ${size}\n0000000000 65535 f \n${offsets.join("")}`;
  const end = `trailer<</Size ${size}/Root 1 0 R>>\nstartxref\n${String(body.length)}\n%%EOF`;
  return Buffer.from(body + table + end, "latin1");
}

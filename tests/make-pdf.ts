/** A small valid PDF with the given number of blank pages. */
export function makePdf(pages: number): Buffer<ArrayBuffer> {
  const kids = Array.from({ length: pages }, (_, i) => `${String(i + 3)} 0 R`);
  const objects = [
    "<</Type/Catalog/Pages 2 0 R>>",
    `<</Type/Pages/Kids[${kids.join(" ")}]/Count ${String(pages)}>>`,
    ...kids.map(() => "<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>"),
  ];
  let body = "%PDF-1.4\n";
  const offsets = objects.map((object, i) => {
    const offset = body.length;
    body += `${String(i + 1)} 0 obj${object}endobj\n`;
    return `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  const size = String(objects.length + 1);
  const table = `xref\n0 ${size}\n0000000000 65535 f \n${offsets.join("")}`;
  const end = `trailer<</Size ${size}/Root 1 0 R>>\nstartxref\n${String(body.length)}\n%%EOF`;
  return Buffer.from(body + table + end);
}

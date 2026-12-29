// The types of @embedpdf/pdfium build on these.
/// <reference types="emscripten" />
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { init, type WrappedPdfiumModule } from "@embedpdf/pdfium";

type Box = Readonly<{ x: number; y: number; width: number; height: number }>;
type Picture = Readonly<{ png: string; width: number; height: number }>;
/** Draws one part of a page, counted from 0, as a PNG in Base64. */
type DrawPicture = (pageIndex: number, box: Box) => Picture;
type Bitmap = Readonly<{ handle: number; width: number; height: number }>;

/** Pixels for each point: 216 dpi, sharp on a dense screen. */
const fullScale = 3;
const maxPixels = 4_000_000;
/** Lines on a picture's edge reach a little past its box. */
const margin = 2;
const white = 0xffffffff;
/** FPDF_ANNOT and FPDF_REVERSE_BYTE_ORDER, which gives RGBA. */
const renderFlags = 0x01 | 0x10;
const compression = 6;

async function loadPdfium(): Promise<WrappedPdfiumModule> {
  const path = fileURLToPath(
    import.meta.resolve("@embedpdf/pdfium/pdfium.wasm"),
  );
  const { buffer } = Uint8Array.from(await readFile(path));
  const pdfium = await init({ wasmBinary: buffer });
  pdfium.PDFiumExt_Init();
  return pdfium;
}

function encode(pdfium: WrappedPdfiumModule, bitmap: Bitmap): string {
  const { malloc, free } = pdfium.pdfium.wasmExports;
  const pixels = pdfium.FPDFBitmap_GetBuffer(bitmap.handle);
  const stride = pdfium.FPDFBitmap_GetStride(bitmap.handle);
  const out = malloc(4);
  const { width, height } = bitmap;
  const size = pdfium.EPDF_PNG_EncodeRGBA(
    pixels,
    width,
    height,
    stride,
    compression,
    out,
  );
  const start = pdfium.pdfium.getValue(out, "i32");
  const png = pdfium.pdfium.HEAPU8.slice(start, start + size);
  free(start);
  free(out);
  return Buffer.from(png).toString("base64");
}

function createBitmap(pdfium: WrappedPdfiumModule, box: Box, scale: number) {
  const width = Math.max(1, Math.round(box.width * scale));
  const height = Math.max(1, Math.round(box.height * scale));
  const handle = pdfium.FPDFBitmap_Create(width, height, 1);
  pdfium.FPDFBitmap_FillRect(handle, 0, 0, width, height, white);
  return { handle, width, height };
}

function draw(pdfium: WrappedPdfiumModule, page: number, box: Box): Picture {
  const { width, height } = box;
  const scale = Math.min(fullScale, Math.sqrt(maxPixels / (width * height)));
  const bitmap = createBitmap(pdfium, box, scale);
  // The page is drawn whole, moved so that only the box falls on the bitmap.
  pdfium.FPDF_RenderPageBitmap(
    bitmap.handle,
    page,
    -Math.round(box.x * scale),
    -Math.round(box.y * scale),
    Math.round(pdfium.FPDF_GetPageWidthF(page) * scale),
    Math.round(pdfium.FPDF_GetPageHeightF(page) * scale),
    0,
    renderFlags,
  );
  const png = encode(pdfium, bitmap);
  pdfium.FPDFBitmap_Destroy(bitmap.handle);
  return { png, width, height };
}

const widen = ({ x, y, width, height }: Box): Box => ({
  x: x - margin,
  y: y - margin,
  width: width + 2 * margin,
  height: height + 2 * margin,
});

/** Opens a PDF for drawing. It stays in memory until the process ends. */
export async function openPictures(pdf: Uint8Array): Promise<DrawPicture> {
  const pdfium = await loadPdfium();
  const start = pdfium.pdfium.wasmExports.malloc(pdf.length);
  pdfium.pdfium.HEAPU8.set(pdf, start);
  const document = pdfium.FPDF_LoadMemDocument(start, pdf.length, "");
  return (pageIndex, box) => {
    const page = pdfium.FPDF_LoadPage(document, pageIndex);
    const picture = draw(pdfium, page, widen(box));
    pdfium.FPDF_ClosePage(page);
    return picture;
  };
}

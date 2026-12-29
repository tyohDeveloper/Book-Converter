import type { ProgramPlan } from "./plan-pdf-program.ts";
import { nameRepacked } from "./name-repacked.ts";

const repackArgs = [
  "--object-streams=generate",
  "--recompress-flate",
  "--compression-level=9",
] as const;

// bug: shrink-form-fields
const redrawArgs = [
  "-sDEVICE=pdfwrite",
  "-dSAFER",
  "-dPDFSETTINGS=/ebook",
  // Converting colors made a scanned book take 16 times as long, for no gain.
  "-sColorConversionStrategy=LeaveColorUnchanged",
  "-dNOPAUSE",
  "-dQUIET",
  "-dBATCH",
  "-dSubsetFonts=true",
  "-dEmbedAllFonts=true",
  "-dDetectDuplicateImages=true",
] as const;

/**
 * Shrinks a PDF in both ways, because neither is always better: qpdf repacks it
 * without loss, and Ghostscript writes it again with smaller pictures.
 */
export function planShrinkPrograms(
  inputPaths: readonly string[],
  outputPath: string,
): readonly ProgramPlan[] {
  const repack = [...repackArgs, ...inputPaths, nameRepacked(outputPath)];
  const redraw = [...redrawArgs, `-sOutputFile=${outputPath}`, ...inputPaths];
  return [
    { program: "qpdf", args: repack, successCodes: [0, 3] },
    // bug: shrink-slow-jpeg-2000
    { program: "gs", args: redraw, successCodes: [0] },
  ];
}

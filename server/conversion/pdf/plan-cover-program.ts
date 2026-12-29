import type { ProgramPlan } from "./plan-pdf-program.ts";

// At 150 dots per inch, a page of an ordinary book is about 1,300 pixels high.
const drawArgs = [
  "-sDEVICE=jpeg",
  "-dSAFER",
  "-dNOPAUSE",
  "-dQUIET",
  "-dBATCH",
  "-dFirstPage=1",
  "-dLastPage=1",
  "-dUseCropBox",
  "-r150",
  "-dTextAlphaBits=4",
  "-dGraphicsAlphaBits=4",
  "-dJPEGQ=85",
] as const;

/** Plans the drawing of a PDF's first page as a JPEG. */
export function planCoverProgram(
  pdfPath: string,
  outputPath: string,
): ProgramPlan {
  const args = [...drawArgs, `-sOutputFile=${outputPath}`, pdfPath];
  return { program: "gs", args, successCodes: [0] };
}

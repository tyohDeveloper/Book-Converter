import type { ProgramPlan } from "../pdf/plan-pdf-program.ts";

/** Plans the reading of one EPUB into a page. */
export function planEpubReader(
  inputPaths: readonly string[],
  outputPath: string,
  fileName = "",
): ProgramPlan {
  const args = [...inputPaths, outputPath, fileName.replace(/\.epub$/i, "")];
  return { program: "prepare-epub", args, successCodes: [0] };
}

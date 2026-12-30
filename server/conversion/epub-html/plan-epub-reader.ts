import type { ProgramPlan } from "../pdf/plan-pdf-program.ts";

/** Plans the reading of one EPUB into a page. */
export function planEpubReader(
  inputPaths: readonly string[],
  outputPath: string,
  fileName: string,
): ProgramPlan {
  const args = [...inputPaths, outputPath, fileName];
  return { program: "prepare-epub", args, successCodes: [0] };
}

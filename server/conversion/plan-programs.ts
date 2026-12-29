import type { JobRequest } from "../../shared/job-request-schema.ts";
import { planDocxPrograms } from "./docx-html/plan-docx-programs.ts";
import { planEpubReader } from "./epub-html/plan-epub-reader.ts";
import { planEpubPrograms } from "./html-epub/plan-epub-programs.ts";
import { planPdfProgram, type ProgramPlan } from "./pdf/plan-pdf-program.ts";
import { planShrinkPrograms } from "./pdf/plan-shrink-programs.ts";

/** Chooses the programs for a job and their arguments, in running order. */
export function planPrograms(
  request: JobRequest,
  inputPaths: readonly string[],
  outputPath: string,
  names: readonly string[] = [],
): readonly ProgramPlan[] {
  switch (request.operation) {
    case "docx-to-html":
      return planDocxPrograms(inputPaths, outputPath);
    case "epub-to-html":
      return [planEpubReader(inputPaths, outputPath, names[0])];
    case "make-epub":
      return planEpubPrograms(request, names, inputPaths, outputPath);
    case "compress":
      return planShrinkPrograms(inputPaths, outputPath);
    default:
      return [planPdfProgram(request.operation, inputPaths, outputPath)];
  }
}

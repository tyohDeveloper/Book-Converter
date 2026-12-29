import type { JobRequest } from "../../shared/job-request-schema.ts";
import { planDocxPrograms } from "./docx-html/plan-docx-programs.ts";
import { planEpubPrograms } from "./html-epub/plan-epub-programs.ts";
import { planPdfProgram, type ProgramPlan } from "./pdf/plan-pdf-program.ts";
import { planShrinkPrograms } from "./pdf/plan-shrink-programs.ts";

/** Chooses the programs for a job and their arguments, in running order. */
export function planPrograms(
  request: JobRequest,
  inputPaths: readonly string[],
  outputPath: string,
  firstName = "",
): readonly ProgramPlan[] {
  switch (request.operation) {
    case "docx-to-html":
      return planDocxPrograms(inputPaths, outputPath);
    case "make-epub": {
      const title = firstName.replace(/\.(?:x?html?|pdf|docx)$/i, "");
      return planEpubPrograms(request, title, inputPaths, outputPath);
    }
    case "compress":
      return planShrinkPrograms(inputPaths, outputPath);
    default:
      return [planPdfProgram(request.operation, inputPaths, outputPath)];
  }
}

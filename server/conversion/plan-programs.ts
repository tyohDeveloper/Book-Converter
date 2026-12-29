import type { JobRequest } from "../../shared/job-request-schema.ts";
import { planDocxPrograms } from "./docx-html/plan-docx-programs.ts";
import { planPdfProgram, type ProgramPlan } from "./pdf/plan-pdf-program.ts";

/** Chooses the programs for a job and their arguments, in running order. */
export function planPrograms(
  operation: JobRequest["operation"],
  inputPaths: readonly string[],
  outputPath: string,
): readonly ProgramPlan[] {
  return operation === "docx-to-html"
    ? planDocxPrograms(inputPaths, outputPath)
    : [planPdfProgram(operation, inputPaths, outputPath)];
}

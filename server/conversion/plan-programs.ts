import type { JobRequest } from "../../shared/job-request-schema.ts";
import { planDocxPrograms } from "./docx-html/plan-docx-programs.ts";
import { planPdfProgram, type ProgramPlan } from "./pdf/plan-pdf-program.ts";
import { planShrinkPrograms } from "./pdf/plan-shrink-programs.ts";

/** Chooses the programs for a job and their arguments, in running order. */
export function planPrograms(
  operation: JobRequest["operation"],
  inputPaths: readonly string[],
  outputPath: string,
): readonly ProgramPlan[] {
  if (operation === "docx-to-html")
    return planDocxPrograms(inputPaths, outputPath);
  if (operation === "compress")
    return planShrinkPrograms(inputPaths, outputPath);
  return [planPdfProgram(operation, inputPaths, outputPath)];
}

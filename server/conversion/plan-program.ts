import type { JobRequest } from "../../shared/job-request-schema.ts";
import { planPandoc } from "./docx-html/plan-pandoc.ts";
import { planPdfProgram, type ProgramPlan } from "./pdf/plan-pdf-program.ts";

/** Chooses the program and arguments for a job. */
export function planProgram(
  operation: JobRequest["operation"],
  inputPaths: readonly string[],
  outputPath: string,
): ProgramPlan {
  return operation === "docx-to-html"
    ? planPandoc(inputPaths, outputPath)
    : planPdfProgram(operation, inputPaths, outputPath);
}

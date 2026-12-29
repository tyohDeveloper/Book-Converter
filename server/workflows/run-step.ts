import type { JobRequest } from "../../shared/job-request-schema.ts";
import type { Result } from "../../shared/result.ts";
import { planPrograms } from "../conversion/plan-programs.ts";
import type { Draft } from "./ports.ts";
import { readEpubPage } from "./read-epub-page.ts";
import { readSmallerDraft } from "./read-smaller-draft.ts";
import type { Workspace } from "./workspace.ts";
import { writeDocxHtml } from "./write-docx-html.ts";
import { writeHtml } from "./write-html.ts";

export type Step = Readonly<{
  /** What the user calls the inputs. */
  names: readonly string[];
  inputPaths: readonly string[];
  outputPath: string;
  directory: string;
  signal: AbortSignal;
}>;

function readOutput(
  workspace: Workspace,
  operation: JobRequest["operation"],
  { names: [name = ""], outputPath }: Step,
): Promise<Result<Draft>> {
  if (operation === "pdf-to-html")
    return writeHtml(workspace, name, outputPath);
  if (operation === "docx-to-html")
    return writeDocxHtml(workspace, name, outputPath);
  if (operation === "epub-to-html")
    return readEpubPage(workspace.blobs, outputPath);
  if (operation === "compress")
    return readSmallerDraft(workspace.blobs, outputPath);
  return workspace.blobs.readDraft(outputPath);
}

/** Runs the programs of one conversion and reads what they made. */
export async function runStep(
  workspace: Workspace,
  request: JobRequest,
  step: Step,
): Promise<Result<Draft>> {
  const { names, inputPaths, outputPath, directory, signal } = step;
  for (const plan of planPrograms(request, inputPaths, outputPath, names)) {
    const run = await workspace.programs.run(plan, directory, signal);
    if (!run.ok) return run;
  }
  return readOutput(workspace, request.operation, step);
}

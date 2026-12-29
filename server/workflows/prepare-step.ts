import type { JobRequest } from "../../shared/job-request-schema.ts";
import type { Result } from "../../shared/result.ts";
import { planCoverProgram } from "../conversion/pdf/plan-cover-program.ts";
import type { StoredFile } from "../session/session-state.ts";
import { runStep, type Step } from "./run-step.ts";
import type { Workspace } from "./workspace.ts";

type Paths = Result<readonly string[]>;
type Job = Readonly<{ request: JobRequest; inputs: readonly StoredFile[] }>;

async function drawCover(
  { programs }: Workspace,
  { inputPaths, directory, signal }: Step,
): Promise<Paths> {
  const path = `${directory}/cover.jpeg`;
  const plan = planCoverProgram(inputPaths[0] ?? "", path);
  const drawn = await programs.run(plan, directory, signal);
  return drawn.ok ? { ok: true, value: [path] } : drawn;
}

/** Turns a PDF or Word file into a page, beside the paths that go with it. */
async function writePage(
  workspace: Workspace,
  request: Extract<JobRequest, { operation: `${string}-to-html` }>,
  step: Step,
): Promise<Paths> {
  const [book = "", ...others] = step.inputPaths;
  const outputPath = `${step.directory}/page.html`;
  const bookStep = { ...step, inputPaths: [book], outputPath };
  const page = await runStep(workspace, request, bookStep);
  return page.ok ? { ok: true, value: [page.value.path, ...others] } : page;
}

/** Makes what an EPUB needs first: a page, and a cover if the PDF has it. */
export async function prepareStep(
  workspace: Workspace,
  { request, inputs }: Job,
  step: Step,
): Promise<Result<Step>> {
  const [book] = inputs;
  if (request.operation !== "make-epub" || !book)
    return { ok: true, value: step };
  if (book.kind !== "pdf" && book.kind !== "docx")
    return { ok: true, value: step };
  const operation = `${book.kind}-to-html` as const;
  const page = await writePage(workspace, { operation, fileId: book.id }, step);
  if (!page.ok) return page;
  const drawsCover = book.kind === "pdf" && request.cover === "first-page";
  const cover: Paths = drawsCover
    ? await drawCover(workspace, step)
    : { ok: true, value: [] };
  if (!cover.ok) return cover;
  const inputPaths = [...page.value, ...cover.value];
  return { ok: true, value: { ...step, inputPaths } };
}

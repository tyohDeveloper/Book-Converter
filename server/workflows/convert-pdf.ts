import type { JobRequest } from "../../shared/job-request-schema.ts";
import type { Result } from "../../shared/result.ts";
import { kindOutput } from "../conversion/file-name/kind-output.ts";
import { nameOutput } from "../conversion/file-name/name-output.ts";
import type { StoredFile } from "../session/session-state.ts";
import { describeOutput } from "./describe-output.ts";
import type { Blobs, Draft } from "./ports.ts";
import { runStep, type Step } from "./run-step.ts";
import { storeDraft } from "./store-draft.ts";
import type { Workspace } from "./workspace.ts";

export type PdfJob = Readonly<{
  sessionId: string;
  request: JobRequest;
  inputs: readonly StoredFile[];
  /** Set when the only input is already there, as `0.pdf`, and not stored. */
  directory?: string;
}>;

async function storeOutput(
  workspace: Workspace,
  { sessionId, request, inputs }: PdfJob,
  draft: Draft,
): Promise<Result<string>> {
  const [first] = inputs;
  const inputBytes = first?.bytes ?? 0;
  if (request.operation === "compress" && draft.bytes >= inputBytes) {
    return { ok: true, value: "This PDF cannot be made smaller." };
  }
  const name = nameOutput(request, first?.name ?? "");
  const kind = kindOutput(request.operation);
  const description = { name, kind, origin: "output" } as const;
  const stored = await storeDraft(workspace, sessionId, draft, description);
  if (!stored.ok) return stored;
  const output = { name, bytes: draft.bytes, path: draft.path };
  const { blobs } = workspace;
  const value = await describeOutput(blobs, request, output, inputBytes);
  return { ok: true, value };
}

async function lendInputs(
  blobs: Blobs,
  { sessionId, inputs, directory: received }: PdfJob,
  directory: string,
): Promise<Result<readonly string[]>> {
  const paths = inputs.map(
    ({ kind }, index) => `${directory}/${String(index)}.${kind}`,
  );
  if (received) return { ok: true, value: paths };
  const lent = await Promise.all(
    inputs.map(({ hash }, i) => blobs.lend(sessionId, hash, paths[i] ?? "")),
  );
  return lent.find((outcome) => !outcome.ok) ?? { ok: true, value: paths };
}

/** Turns a PDF or Word file into the page that its EPUB is made from. */
async function writePage(
  workspace: Workspace,
  { request, inputs }: PdfJob,
  step: Step,
): Promise<Result<Step>> {
  const kind = inputs[0]?.kind;
  const fileId = inputs[0]?.id ?? "";
  if (request.operation !== "make-epub" || !(kind === "pdf" || kind === "docx"))
    return { ok: true, value: step };
  const operation = `${kind}-to-html` as const;
  const [book = "", ...cover] = step.inputPaths;
  const outputPath = `${step.directory}/page.html`;
  const bookStep = { ...step, inputPaths: [book], outputPath };
  const page = await runStep(workspace, { operation, fileId }, bookStep);
  return page.ok
    ? { ok: true, value: { ...step, inputPaths: [page.value.path, ...cover] } }
    : page;
}

/** Runs a job's programs and stores its output. Returns a message to show. */
export async function convertPdf(
  workspace: Workspace,
  job: PdfJob,
  directory: string,
  signal: AbortSignal,
): Promise<Result<string>> {
  const { request } = job;
  const inputs = await lendInputs(workspace.blobs, job, directory);
  if (!inputs.ok) return inputs;
  const step = await writePage(workspace, job, {
    name: job.inputs[0]?.name ?? "",
    inputPaths: inputs.value,
    // The extension matters: pandoc takes the output format from it.
    outputPath: `${directory}/output.${kindOutput(request.operation)}`,
    directory,
    signal,
  });
  if (!step.ok) return step;
  const draft = await runStep(workspace, request, step.value);
  return draft.ok ? storeOutput(workspace, job, draft.value) : draft;
}

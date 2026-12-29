import type { JobRequest } from "../../shared/job-request-schema.ts";
import type { Result } from "../../shared/result.ts";
import { kindOutput } from "../conversion/file-name/kind-output.ts";
import { nameOutput } from "../conversion/file-name/name-output.ts";
import { planPrograms } from "../conversion/plan-programs.ts";
import type { StoredFile } from "../session/session-state.ts";
import { describeOutput } from "./describe-output.ts";
import type { Blobs, Draft } from "./ports.ts";
import { readSmallerDraft } from "./read-smaller-draft.ts";
import { storeDraft } from "./store-draft.ts";
import type { Workspace } from "./workspace.ts";
import { writeDocxHtml } from "./write-docx-html.ts";
import { writeHtml } from "./write-html.ts";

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

function readOutput(
  workspace: Workspace,
  { request, inputs }: PdfJob,
  path: string,
): Promise<Result<Draft>> {
  const name = inputs[0]?.name ?? "";
  if (request.operation === "pdf-to-html")
    return writeHtml(workspace, name, path);
  if (request.operation === "docx-to-html")
    return writeDocxHtml(workspace, name, path);
  if (request.operation === "compress")
    return readSmallerDraft(workspace.blobs, path);
  return workspace.blobs.readDraft(path);
}

/** Runs a job's program and stores its output. Returns a message to show. */
export async function convertPdf(
  workspace: Workspace,
  job: PdfJob,
  directory: string,
  signal: AbortSignal,
): Promise<Result<string>> {
  const { blobs, programs } = workspace;
  const { request } = job;
  // The extension matters: pandoc takes the output format from it.
  const path = `${directory}/output.${kindOutput(request.operation)}`;
  const name = job.inputs[0]?.name;
  const inputs = await lendInputs(blobs, job, directory);
  if (!inputs.ok) return inputs;
  for (const plan of planPrograms(request, inputs.value, path, name)) {
    const run = await programs.run(plan, directory, signal);
    if (!run.ok) return run;
  }
  const draft = await readOutput(workspace, job, path);
  return draft.ok ? storeOutput(workspace, job, draft.value) : draft;
}

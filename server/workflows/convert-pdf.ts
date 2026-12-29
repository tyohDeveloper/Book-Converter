import type { JobRequest } from "../../shared/job-request-schema.ts";
import type { Result } from "../../shared/result.ts";
import { nameOutput } from "../conversion/file-name/name-output.ts";
import { describeShrinking } from "../conversion/pdf/describe-shrinking.ts";
import { planPrograms } from "../conversion/plan-programs.ts";
import type { StoredFile } from "../session/session-state.ts";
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
  const isShrinking = request.operation === "compress";
  if (isShrinking && draft.bytes >= inputBytes) {
    return { ok: true, value: "This PDF cannot be made smaller." };
  }
  const name = nameOutput(request, first?.name ?? "");
  const kind = request.operation.endsWith("-to-html") ? "html" : "pdf";
  const description = { name, kind, origin: "output" } as const;
  const stored = await storeDraft(workspace, sessionId, draft, description);
  const message = isShrinking
    ? describeShrinking(name, inputBytes, draft.bytes)
    : `Created ${name}.`;
  return stored.ok ? { ok: true, value: message } : stored;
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
  const { operation } = job.request;
  // The extension matters: pandoc takes the output format from it.
  const extension = operation === "docx-to-html" ? "html" : "pdf";
  const path = `${directory}/output.${extension}`;
  const inputs = await lendInputs(blobs, job, directory);
  if (!inputs.ok) return inputs;
  for (const plan of planPrograms(operation, inputs.value, path)) {
    const run = await programs.run(plan, directory, signal);
    if (!run.ok) return run;
  }
  const draft = await readOutput(workspace, job, path);
  return draft.ok ? storeOutput(workspace, job, draft.value) : draft;
}

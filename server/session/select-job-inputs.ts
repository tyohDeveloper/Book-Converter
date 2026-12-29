import type { JobRequest } from "../../shared/job-request-schema.ts";
import type { Result } from "../../shared/result.ts";
import { findFile } from "./find-file.ts";
import type { SessionState, StoredFile } from "./session-state.ts";

function toPdf(file: StoredFile): Result<StoredFile> {
  if (file.kind === "pdf") return { ok: true, value: file };
  const message = `${file.name} is not a PDF.`;
  return { ok: false, failure: { code: "unsupported-file", message } };
}

/** Finds the files a job reads, in the order the request gives them. */
export function selectJobInputs(
  state: SessionState,
  request: JobRequest,
): Result<readonly StoredFile[]> {
  const ids =
    request.operation === "combine" ? request.fileIds : [request.fileId];
  const inputs: StoredFile[] = [];
  for (const id of ids) {
    const found = findFile(state, id);
    const pdf = found.ok ? toPdf(found.value) : found;
    if (!pdf.ok) return pdf;
    inputs.push(pdf.value);
  }
  return { ok: true, value: inputs };
}

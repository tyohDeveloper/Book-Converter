import type { JobRequest } from "../../shared/job-request-schema.ts";
import type { Result } from "../../shared/result.ts";
import { findFile } from "./find-file.ts";
import type { SessionState, StoredFile } from "./session-state.ts";

function requireKind(
  file: StoredFile,
  kind: "pdf" | "docx",
): Result<StoredFile> {
  if (file.kind === kind) return { ok: true, value: file };
  const wanted = kind === "pdf" ? "PDF" : "Word file (.docx)";
  const message = `${file.name} is not a ${wanted}.`;
  return { ok: false, failure: { code: "unsupported-file", message } };
}

/** Finds the files a job reads, in the order the request gives them. */
export function selectJobInputs(
  state: SessionState,
  request: JobRequest,
): Result<readonly StoredFile[]> {
  const ids =
    request.operation === "combine" ? request.fileIds : [request.fileId];
  const kind = request.operation === "docx-to-html" ? "docx" : "pdf";
  const inputs: StoredFile[] = [];
  for (const id of ids) {
    const found = findFile(state, id);
    const input = found.ok ? requireKind(found.value, kind) : found;
    if (!input.ok) return input;
    inputs.push(input.value);
  }
  return { ok: true, value: inputs };
}

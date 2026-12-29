import type { JobRequest } from "../../shared/job-request-schema.ts";
import type { Result } from "../../shared/result.ts";
import { findFile } from "./find-file.ts";
import type { SessionState, StoredFile } from "./session-state.ts";

type Wanted = Readonly<{
  kinds: readonly StoredFile["kind"][];
  label: string;
}>;

function chooseWanted(operation: JobRequest["operation"]): Wanted {
  if (operation === "docx-to-html")
    return { kinds: ["docx"], label: "a Word file (.docx)" };
  if (operation === "make-epub")
    return {
      kinds: ["html", "xhtml", "docx", "pdf"],
      label: "an HTML, Word or PDF file",
    };
  return { kinds: ["pdf"], label: "a PDF" };
}

function requireKind(file: StoredFile, wanted: Wanted): Result<StoredFile> {
  if (wanted.kinds.includes(file.kind)) return { ok: true, value: file };
  const message = `${file.name} is not ${wanted.label}.`;
  return { ok: false, failure: { code: "unsupported-file", message } };
}

/** Finds the files a job reads, in the order the request gives them. */
export function selectJobInputs(
  state: SessionState,
  request: JobRequest,
): Result<readonly StoredFile[]> {
  const ids =
    request.operation === "combine" ? request.fileIds : [request.fileId];
  const wanted = chooseWanted(request.operation);
  const inputs: StoredFile[] = [];
  for (const id of ids) {
    const found = findFile(state, id);
    const input = found.ok ? requireKind(found.value, wanted) : found;
    if (!input.ok) return input;
    inputs.push(input.value);
  }
  return { ok: true, value: inputs };
}

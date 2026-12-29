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
  if (operation === "epub-to-html")
    return { kinds: ["epub"], label: "an EPUB" };
  if (operation === "make-epub")
    return { kinds: ["html", "xhtml"], label: "an HTML file" };
  return { kinds: ["pdf"], label: "a PDF" };
}

function requireKind(file: StoredFile, wanted: Wanted): Result<StoredFile> {
  if (wanted.kinds.includes(file.kind)) return { ok: true, value: file };
  const message = `${file.name} is not ${wanted.label}.`;
  return { ok: false, failure: { code: "unsupported-file", message } };
}

const cover: Wanted = { kinds: ["jpeg", "png"], label: "a JPEG or PNG" };

/** Lists what a job reads and what kind each file must be. */
function listWanted(
  request: JobRequest,
): readonly (readonly [string, Wanted])[] {
  const wanted = chooseWanted(request.operation);
  if (request.operation === "combine")
    return request.fileIds.map((id) => [id, wanted]);
  if (request.operation !== "make-epub") return [[request.fileId, wanted]];
  const pages = request.fileIds.map((id) => [id, wanted] as const);
  const { coverId } = request;
  return coverId === null ? pages : [...pages, [coverId, cover]];
}

/** Finds the files a job reads, in the order the request gives them. */
export function selectJobInputs(
  state: SessionState,
  request: JobRequest,
): Result<readonly StoredFile[]> {
  const inputs: StoredFile[] = [];
  for (const [id, wanted] of listWanted(request)) {
    const found = findFile(state, id);
    const input = found.ok ? requireKind(found.value, wanted) : found;
    if (!input.ok) return input;
    inputs.push(input.value);
  }
  return { ok: true, value: inputs };
}

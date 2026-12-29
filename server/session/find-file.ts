import type { Result } from "../../shared/result.ts";
import type { SessionState, StoredFile } from "./session-state.ts";

export function findFile(
  state: SessionState,
  fileId: string,
): Result<StoredFile> {
  const file = state.files.find((candidate) => candidate.id === fileId);
  if (file) return { ok: true, value: file };
  const message = "That file is no longer in this session.";
  return { ok: false, failure: { code: "not-found", message } };
}

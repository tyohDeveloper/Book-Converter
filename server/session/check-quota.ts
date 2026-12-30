import type { Result } from "../../shared/result.ts";
import type { SessionState } from "./session-state.ts";

export function checkQuota(
  state: SessionState,
  addedBytes: number,
  maxSessionBytes: number,
): Result<null> {
  const heldBytes = state.files.reduce((sum, file) => sum + file.bytes, 0);
  if (heldBytes + addedBytes <= maxSessionBytes) {
    return { ok: true, value: null };
  }
  const message =
    "This session is full. Remove some files or clean up, then try again.";
  return { ok: false, failure: { code: "session-full", message } };
}

import type { Result } from "../../shared/result.ts";
import type { SessionState } from "./session-state.ts";

/** Starts an empty session, unless another one is holding work. */
export function startSession(
  current: SessionState | null,
  id: string,
  takeOver: boolean,
): Result<SessionState> {
  const isHoldingWork =
    current !== null &&
    (current.files.length > 0 || current.job?.status === "running");
  if (isHoldingWork && !takeOver) {
    const message = "Book Converter is in use in another window.";
    return { ok: false, failure: { code: "in-use", message } };
  }
  return { ok: true, value: { id, files: [], job: null } };
}

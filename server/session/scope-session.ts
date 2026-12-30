import type { Result } from "../../shared/result.ts";
import type { SessionState } from "./session-state.ts";

/** The scoping rule (C-10): only the live session's identifier reaches data. */
export function scopeSession(
  current: SessionState | null,
  id: string | undefined,
): Result<SessionState> {
  if (current !== null && id !== undefined && current.id === id) {
    return { ok: true, value: current };
  }
  const message = "This session has ended. Start a new one to continue.";
  return { ok: false, failure: { code: "session-ended", message } };
}

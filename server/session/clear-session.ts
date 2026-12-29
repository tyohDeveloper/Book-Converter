import type { SessionState } from "./session-state.ts";

export function clearSession(state: SessionState): SessionState {
  return { ...state, files: [], job: null };
}

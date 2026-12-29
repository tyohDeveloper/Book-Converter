import type { SessionState } from "./session-state.ts";

export function removeFile(state: SessionState, fileId: string): SessionState {
  return { ...state, files: state.files.filter((file) => file.id !== fileId) };
}

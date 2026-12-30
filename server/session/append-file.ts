import type { SessionState, StoredFile } from "./session-state.ts";

export function appendFile(
  state: SessionState,
  file: StoredFile,
): SessionState {
  return { ...state, files: [...state.files, file] };
}

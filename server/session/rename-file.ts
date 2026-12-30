import type { SessionState } from "./session-state.ts";

export function renameFile(
  state: SessionState,
  fileId: string,
  name: string,
): SessionState {
  const files = state.files.map((file) =>
    file.id === fileId ? { ...file, name } : file,
  );
  return { ...state, files };
}

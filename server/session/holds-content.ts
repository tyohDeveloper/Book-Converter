import type { SessionState } from "./session-state.ts";

/** Content is stored once per hash, so two files can share it. */
export function holdsContent(state: SessionState, hash: string): boolean {
  return state.files.some((file) => file.hash === hash);
}

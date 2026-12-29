import type { SessionView } from "../../shared/session-view-schema.ts";
import type { SessionState } from "./session-state.ts";

/** What the client may see: no session identifier and no content hashes. */
export function toSessionView(state: SessionState): SessionView {
  const files = state.files.map(({ id, name, kind, bytes, origin }) => ({
    id,
    name,
    kind,
    bytes,
    origin,
  }));
  return { files, job: state.job };
}

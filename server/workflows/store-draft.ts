import type { FileView } from "../../shared/session-view-schema.ts";
import type { Result } from "../../shared/result.ts";
import { appendFile } from "../session/append-file.ts";
import { checkQuota } from "../session/check-quota.ts";
import { scopeSession } from "../session/scope-session.ts";
import type { Draft } from "./ports.ts";
import type { Workspace } from "./workspace.ts";

type Description = Pick<FileView, "name" | "kind" | "origin">;

/** Moves a finished draft into the session, if there is room for it. */
export function storeDraft(
  workspace: Workspace,
  sessionId: string,
  draft: Draft,
  description: Description,
): Promise<Result<null>> {
  const { session, blobs, limits, newId } = workspace;
  return workspace.storage(async () => {
    const scoped = scopeSession(session.current(), sessionId);
    if (!scoped.ok) return scoped;
    const room = checkQuota(scoped.value, draft.bytes, limits.maxSessionBytes);
    if (!room.ok) return room;
    const kept = await blobs.keep(sessionId, draft);
    if (!kept.ok) return kept;
    const stillOpen = scopeSession(session.current(), sessionId);
    if (!stillOpen.ok) return stillOpen;
    const { bytes, hash } = draft;
    const file = { id: newId(), bytes, hash, ...description };
    session.update((state) => appendFile(state, file));
    return kept;
  });
}

import type { Result } from "../../shared/result.ts";
import { findFile } from "../session/find-file.ts";
import { holdsContent } from "../session/holds-content.ts";
import { removeFile } from "../session/remove-file.ts";
import { scopeSession } from "../session/scope-session.ts";
import type { Workspace } from "./workspace.ts";

/** Deletes the content first, so a failure leaves the file listed. */
export function deleteFile(
  { session, blobs, storage }: Workspace,
  sessionId: string,
  fileId: string,
): Promise<Result<null>> {
  return storage(async () => {
    const scoped = scopeSession(session.current(), sessionId);
    if (!scoped.ok) return scoped;
    const file = findFile(scoped.value, fileId);
    if (!file.ok) return file;
    const { hash } = file.value;
    const isShared = holdsContent(removeFile(scoped.value, fileId), hash);
    if (!isShared) {
      const removed = await blobs.remove(sessionId, hash);
      if (!removed.ok) return removed;
    }
    session.update((state) => removeFile(state, fileId));
    return { ok: true, value: null };
  });
}

import type { Result } from "../../shared/result.ts";
import { clearSession } from "../session/clear-session.ts";
import type { WorkspaceWithJobs } from "./workspace.ts";

/** Stops any conversion, then deletes every temporary file. */
export async function cleanUpFiles({
  session,
  blobs,
  storage,
  jobs,
}: WorkspaceWithJobs): Promise<Result<null>> {
  await jobs.cancel();
  return storage(async () => {
    session.update(clearSession);
    return blobs.empty();
  });
}

import type { Result } from "../../shared/result.ts";
import { startSession } from "../session/start-session.ts";
import type { WorkspaceWithJobs } from "./workspace.ts";

/** Starts a session; taking over stops the previous session's conversion. */
export async function openSession(
  { session, jobs, newId }: WorkspaceWithJobs,
  takeOver: boolean,
): Promise<Result<string>> {
  const allowed = startSession(session.current(), newId(), takeOver);
  if (!allowed.ok) return allowed;
  session.replace(allowed.value);
  await jobs.cancel();
  return { ok: true, value: allowed.value.id };
}

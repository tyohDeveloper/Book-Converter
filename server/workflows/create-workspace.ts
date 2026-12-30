import { createSessionHolder } from "../session/create-session-holder.ts";
import { createJobRunner } from "./create-job-runner.ts";
import { createSerialQueue } from "./create-serial-queue.ts";
import type { Workspace, WorkspaceWithJobs } from "./workspace.ts";

type Outside = Pick<Workspace, "blobs" | "programs" | "newId" | "limits">;

export function createWorkspace(outside: Outside): WorkspaceWithJobs {
  const session = createSessionHolder();
  const workspace = { ...outside, session, storage: createSerialQueue() };
  return { ...workspace, jobs: createJobRunner(workspace) };
}

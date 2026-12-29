import type { JobRequest } from "../../shared/job-request-schema.ts";
import type { Result } from "../../shared/result.ts";
import { beginJob } from "../session/begin-job.ts";
import { scopeSession } from "../session/scope-session.ts";
import { selectJobInputs } from "../session/select-job-inputs.ts";
import type { WorkspaceWithJobs } from "./workspace.ts";

export function startJob(
  { session, jobs, newId }: WorkspaceWithJobs,
  sessionId: string,
  request: JobRequest,
): Result<null> {
  const scoped = scopeSession(session.current(), sessionId);
  if (!scoped.ok) return scoped;
  const inputs = selectJobInputs(scoped.value, request);
  if (!inputs.ok) return inputs;
  const jobId = newId();
  const begun = beginJob(scoped.value, jobId, request.operation);
  if (!begun.ok) return begun;
  session.replace(begun.value);
  jobs.start(jobId, { sessionId, request, inputs: inputs.value });
  return { ok: true, value: null };
}

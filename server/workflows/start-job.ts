import type { JobRequest } from "../../shared/job-request-schema.ts";
import type { Result } from "../../shared/result.ts";
import { beginJob } from "../session/begin-job.ts";
import { scopeSession } from "../session/scope-session.ts";
import { selectJobInputs } from "../session/select-job-inputs.ts";
import type { SessionState } from "../session/session-state.ts";
import type { PdfJob } from "./convert-pdf.ts";
import type { WorkspaceWithJobs } from "./workspace.ts";

function plan(
  state: SessionState,
  requests: readonly JobRequest[],
): Result<readonly PdfJob[]> {
  const jobs: PdfJob[] = [];
  for (const request of requests) {
    const inputs = selectJobInputs(state, request);
    if (!inputs.ok) return inputs;
    jobs.push({ sessionId: state.id, request, inputs: inputs.value });
  }
  return { ok: true, value: jobs };
}

/** Starts one job whose parts, one for each request, run one after another. */
export function startJob(
  { session, jobs, newId }: WorkspaceWithJobs,
  sessionId: string,
  requests: readonly JobRequest[],
): Result<null> {
  const scoped = scopeSession(session.current(), sessionId);
  if (!scoped.ok) return scoped;
  const parts = plan(scoped.value, requests);
  if (!parts.ok) return parts;
  const jobId = newId();
  const operation = requests[0]?.operation ?? "combine";
  const begun = beginJob(scoped.value, jobId, operation, requests.length);
  if (!begun.ok) return begun;
  session.replace(begun.value);
  jobs.start(jobId, parts.value);
  return { ok: true, value: null };
}

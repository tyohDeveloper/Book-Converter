import type { Result } from "../../shared/result.ts";
import type { SessionState } from "./session-state.ts";

/** Records that one part of the running job has ended, and why if it failed. */
export function countPart(
  state: SessionState,
  jobId: string,
  name: string,
  outcome: Result<string>,
): SessionState {
  const { job } = state;
  if (job?.id !== jobId || job.status !== "running") return state;
  const failures = outcome.ok
    ? job.failures
    : [...job.failures, { name, message: outcome.failure.message }];
  return { ...state, job: { ...job, done: job.done + 1, failures } };
}

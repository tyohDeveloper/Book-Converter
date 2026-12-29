import type { Result } from "../../shared/result.ts";
import type { SessionState } from "./session-state.ts";

/** Records an outcome, unless the job is no longer the running one. */
export function finishJob(
  state: SessionState,
  jobId: string,
  outcome: Result<string>,
): SessionState {
  if (state.job?.id !== jobId || state.job.status !== "running") return state;
  if (outcome.ok) {
    const job = { ...state.job, status: "succeeded", message: outcome.value };
    return { ...state, job: { ...job, status: "succeeded" } };
  }
  const { code, message } = outcome.failure;
  const status = code === "cancelled" ? "cancelled" : "failed";
  return { ...state, job: { ...state.job, status, message } };
}

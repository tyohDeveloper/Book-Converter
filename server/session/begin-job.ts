import type { JobView } from "../../shared/session-view-schema.ts";
import type { Result } from "../../shared/result.ts";
import type { SessionState } from "./session-state.ts";

export function beginJob(
  state: SessionState,
  id: string,
  operation: JobView["operation"],
  total = 1,
): Result<SessionState> {
  if (state.job?.status === "running") {
    const message = "Another conversion is running. Wait for it or cancel it.";
    return { ok: false, failure: { code: "job-running", message } };
  }
  const progress = { done: 0, total, failures: [] } as const;
  const job: JobView = {
    id,
    operation,
    status: "running",
    message: "",
    ...progress,
  };
  return { ok: true, value: { ...state, job } };
}

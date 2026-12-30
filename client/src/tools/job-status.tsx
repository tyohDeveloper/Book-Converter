import type { JobView } from "../../../shared/session-view-schema.ts";
import { JobFailures } from "./job-failures.tsx";
import type { Changes } from "../session/use-changes.ts";

type Props = Readonly<{ job: JobView | null; changes: Changes }>;

function describeProgress({ done, total }: JobView): string {
  if (total === 1) return "Converting…";
  return `Converting ${String(Math.min(done + 1, total))} of ${String(total)}…`;
}

export function JobStatus({ job, changes }: Props) {
  const isRunning = job?.status === "running";
  const text = isRunning ? describeProgress(job) : (job?.message ?? "");
  return (
    <div className="row">
      <p
        role="status"
        className={job?.status === "failed" ? "error" : undefined}
        data-testid="display-job-status"
      >
        {changes.busy ? `${changes.busy}…` : text}
      </p>
      {isRunning && (
        <button
          type="button"
          data-testid="button-job-cancel"
          onClick={() => void changes.cancelJob()}
        >
          Cancel
        </button>
      )}
      <JobFailures job={job} />
    </div>
  );
}

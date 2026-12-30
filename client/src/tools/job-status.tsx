import type { JobView } from "../../../shared/session-view-schema.ts";
import type { Changes } from "../session/use-changes.ts";

type Props = Readonly<{ job: JobView | null; changes: Changes }>;

export function JobStatus({ job, changes }: Props) {
  const isRunning = job?.status === "running";
  const text = isRunning ? "Converting…" : (job?.message ?? "");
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
    </div>
  );
}

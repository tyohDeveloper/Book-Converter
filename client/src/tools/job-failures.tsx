import type { JobView } from "../../../shared/session-view-schema.ts";

/** Lists the files that failed. A job on one file says so in its message. */
export function JobFailures({ job }: Readonly<{ job: JobView | null }>) {
  if (!job || job.total === 1 || job.failures.length === 0) return null;
  return (
    <ul className="error" data-testid="display-job-failures">
      {job.failures.map(({ name, message }, index) => (
        <li key={index}>
          {name}: {message}
        </li>
      ))}
    </ul>
  );
}

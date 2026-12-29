import type { Result } from "../../shared/result.ts";
import { finishJob } from "../session/finish-job.ts";
import { convertPdf, type PdfJob } from "./convert-pdf.ts";
import type { Workspace } from "./workspace.ts";

export type JobRunner = Readonly<{
  start: (jobId: string, job: PdfJob) => void;
  /** Stops the running job, if any, and waits until it has let go. */
  cancel: () => Promise<void>;
}>;

async function runInWorkDirectory(
  workspace: Workspace,
  job: PdfJob,
  signal: AbortSignal,
): Promise<Result<string>> {
  const directory = job.directory
    ? ({ ok: true, value: job.directory } as const)
    : await workspace.blobs.createWorkDirectory(job.sessionId);
  if (!directory.ok) return directory;
  const outcome = await convertPdf(workspace, job, directory.value, signal);
  const removed = await workspace.blobs.removeWorkDirectory(directory.value);
  return outcome.ok && !removed.ok ? removed : outcome;
}

/** Runs one job at a time; the session state refuses a second one. */
export function createJobRunner(workspace: Workspace): JobRunner {
  let running: Promise<void> = Promise.resolve();
  let controller = new AbortController();
  return {
    start: (jobId, job) => {
      controller = new AbortController();
      const timeout = AbortSignal.timeout(workspace.limits.jobTimeoutMs);
      const signal = AbortSignal.any([controller.signal, timeout]);
      running = runInWorkDirectory(workspace, job, signal).then((outcome) => {
        workspace.session.update((state) => finishJob(state, jobId, outcome));
      });
    },
    cancel: () => {
      controller.abort();
      return running;
    },
  };
}

import type { Result } from "../../shared/result.ts";
import { countPart } from "../session/count-part.ts";
import { finishJob } from "../session/finish-job.ts";
import { sumUpParts } from "../session/sum-up-parts.ts";
import { convertPdf, type PdfJob } from "./convert-pdf.ts";
import type { Workspace } from "./workspace.ts";

export type JobRunner = Readonly<{
  start: (jobId: string, parts: readonly PdfJob[]) => void;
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

/** Goes through the parts in order. One that fails does not stop the others. */
async function runParts(
  workspace: Workspace,
  jobId: string,
  parts: readonly PdfJob[],
  cancelled: AbortSignal,
): Promise<void> {
  const { session, limits } = workspace;
  const outcomes: Result<string>[] = [];
  for (const part of parts) {
    const timeout = AbortSignal.timeout(limits.jobTimeoutMs);
    const signal = AbortSignal.any([cancelled, timeout]);
    const outcome = await runInWorkDirectory(workspace, part, signal);
    if (cancelled.aborted && parts.length > 1) break;
    outcomes.push(outcome);
    const name = part.inputs[0]?.name ?? "";
    session.update((state) => countPart(state, jobId, name, outcome));
  }
  const outcome = sumUpParts(outcomes, parts.length);
  session.update((state) => finishJob(state, jobId, outcome));
}

/** Runs one job at a time; the session state refuses a second one. */
export function createJobRunner(workspace: Workspace): JobRunner {
  let running: Promise<void> = Promise.resolve();
  let controller = new AbortController();
  return {
    start: (jobId, parts) => {
      controller = new AbortController();
      running = runParts(workspace, jobId, parts, controller.signal);
    },
    cancel: () => {
      controller.abort();
      return running;
    },
  };
}

import type { JobRequest } from "../../../shared/job-request-schema.ts";
import type {
  FileView,
  SessionView,
} from "../../../shared/session-view-schema.ts";
import { downloadFile } from "../api/download-file.ts";
import { downloadZip } from "../api/download-zip.ts";
import type { Reply } from "../api/request-server.ts";
import { changeRequests } from "./change-requests.ts";
import { useChangeStatus } from "./use-change-status.ts";

type Status = ReturnType<typeof useChangeStatus>;

async function uploadAll(files: readonly File[], change: Status["change"]) {
  for (const file of files) {
    const label = `Uploading ${file.name}`;
    const isDone = await change(label, () => changeRequests.upload(file));
    if (!isDone) return;
  }
}

async function download(file: FileView, setError: Status["setError"]) {
  setError("");
  const isDone = await downloadFile(file);
  if (!isDone) setError(`${file.name} could not be downloaded.`);
}

async function downloadAll(
  files: readonly FileView[],
  setError: Status["setError"],
) {
  setError("");
  const isDone = await downloadZip(files.map(({ id }) => id));
  if (!isDone) setError("The files could not be downloaded.");
}

/** The changes a view can ask for, with what is in progress and what failed. */
export function useChanges(show: (reply: Reply<SessionView>) => void) {
  const { error, busy, change, setError } = useChangeStatus(show);
  const { deleteFile, startJob, shrink, cancelJob, cleanUp } = changeRequests;
  return {
    error,
    busy,
    upload: (files: readonly File[]) => uploadAll(files, change),
    shrink: (file: File) => change(`Sending ${file.name}`, () => shrink(file)),
    download: (file: FileView) => download(file, setError),
    downloadAll: (files: readonly FileView[]) => downloadAll(files, setError),
    deleteFile: (file: FileView) =>
      change(`Removing ${file.name}`, () => deleteFile(file)),
    startJob: (request: JobRequest | readonly JobRequest[]) =>
      change("Starting", () => startJob(request)),
    cancelJob: () => change("Cancelling", cancelJob),
    cleanUp: () => change("Cleaning up", cleanUp),
  };
}

export type Changes = ReturnType<typeof useChanges>;

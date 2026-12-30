import type { Result } from "../../shared/result.ts";
import { cleanFileName } from "../conversion/file-name/clean-file-name.ts";
import { detectFileKind } from "../conversion/file-name/detect-file-kind.ts";
import { beginJob } from "../session/begin-job.ts";
import { scopeSession } from "../session/scope-session.ts";
import type { StoredFile } from "../session/session-state.ts";
import type { Upload } from "./receive-upload.ts";
import type { WorkspaceWithJobs } from "./workspace.ts";

async function receive(
  { blobs, limits, newId }: WorkspaceWithJobs,
  upload: Upload,
  directory: string,
): Promise<Result<StoredFile>> {
  const path = `${directory}/0.pdf`;
  const draft = await blobs.writeDraft(
    upload.content,
    path,
    limits.maxShrinkBytes,
  );
  if (!draft.ok) return draft;
  const { bytes, hash, head } = draft.value;
  const name = cleanFileName(upload.name);
  if (detectFileKind(name, head) !== "pdf") {
    const message = `${name} is not a PDF.`;
    return { ok: false, failure: { code: "unsupported-file", message } };
  }
  const file = { id: newId(), name, bytes, hash } as const;
  return { ok: true, value: { ...file, kind: "pdf", origin: "upload" } };
}

function start(
  { session, jobs, newId }: WorkspaceWithJobs,
  sessionId: string,
  input: StoredFile,
  directory: string,
): Result<null> {
  const scoped = scopeSession(session.current(), sessionId);
  if (!scoped.ok) return scoped;
  const jobId = newId();
  const begun = beginJob(scoped.value, jobId, "compress");
  if (!begun.ok) return begun;
  session.replace(begun.value);
  const request = { operation: "compress", fileId: input.id } as const;
  jobs.start(jobId, [{ sessionId, request, inputs: [input], directory }]);
  return { ok: true, value: null };
}

/**
 * Shrinks a PDF that never becomes a session file. It is on disk only in the
 * job's directory, because a PDF's index is at its end and must be read first.
 */
export async function shrinkUpload(
  workspace: WorkspaceWithJobs,
  upload: Upload,
): Promise<Result<null>> {
  const { blobs } = workspace;
  const directory = await blobs.createWorkDirectory(upload.sessionId);
  if (!directory.ok) return directory;
  const input = await receive(workspace, upload, directory.value);
  const started = input.ok
    ? start(workspace, upload.sessionId, input.value, directory.value)
    : input;
  if (!started.ok) await blobs.removeWorkDirectory(directory.value);
  return started;
}

import type { Readable } from "node:stream";
import type { Result } from "../../shared/result.ts";
import { cleanFileName } from "../conversion/file-name/clean-file-name.ts";
import { detectFileKind } from "../conversion/file-name/detect-file-kind.ts";
import { storeDraft } from "./store-draft.ts";
import type { Workspace } from "./workspace.ts";

async function writeAndStore(
  workspace: Workspace,
  upload: Upload,
  directory: string,
): Promise<Result<null>> {
  const { blobs, limits } = workspace;
  const path = `${directory}/upload`;
  const draft = await blobs.writeDraft(
    upload.content,
    path,
    limits.maxFileBytes,
  );
  if (!draft.ok) return draft;
  const name = cleanFileName(upload.name);
  const kind = detectFileKind(name, draft.value.head);
  if (kind === null) {
    const message = `${name} is not a supported PDF, DOCX, EPUB, HTML, CSS, JPEG or PNG file.`;
    return { ok: false, failure: { code: "unsupported-file", message } };
  }
  const description = { name, kind, origin: "upload" } as const;
  return storeDraft(workspace, upload.sessionId, draft.value, description);
}

export type Upload = Readonly<{
  sessionId: string;
  name: string;
  content: Readable;
}>;

export async function receiveUpload(
  workspace: Workspace,
  upload: Upload,
): Promise<Result<null>> {
  const { blobs } = workspace;
  const directory = await blobs.createWorkDirectory(upload.sessionId);
  if (!directory.ok) return directory;
  const stored = await writeAndStore(workspace, upload, directory.value);
  const removed = await blobs.removeWorkDirectory(directory.value);
  return stored.ok ? removed : stored;
}

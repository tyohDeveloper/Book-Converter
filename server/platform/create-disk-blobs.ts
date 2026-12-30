import { randomUUID } from "node:crypto";
import { link, mkdir, open, readFile, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import type { Readable } from "node:stream";
import type { Blobs, Draft } from "../workflows/ports.ts";
import { captureStorage } from "./capture-storage.ts";
import { emptyRoot } from "./empty-root.ts";
import { measureDirectory } from "./measure-directory.ts";
import { readDraft } from "./read-draft.ts";
import { writeDraft } from "./write-draft.ts";

const done = () => null;

async function flatten<T>(outcome: ReturnType<typeof captureStorage<T>>) {
  const result = await outcome;
  return result.ok ? result.value : result;
}

const locateIn = (root: string) => (sessionId: string, hash: string) =>
  join(root, sessionId, "files", hash);

/** Directories and drafts: `<root>/<session>/work/<id>/`. */
function createWorkBlobs(root: string) {
  return {
    createWorkDirectory: (sessionId: string) =>
      captureStorage(async () => {
        const path = join(root, sessionId, "work", randomUUID());
        await mkdir(path, { recursive: true });
        await mkdir(join(root, sessionId, "files"), { recursive: true });
        return path;
      }),
    removeWorkDirectory: (path: string) =>
      captureStorage(() =>
        rm(path, { recursive: true, force: true }).then(done),
      ),
    writeDraft: (source: Readable, path: string, maxBytes: number) =>
      flatten(captureStorage(() => writeDraft(source, path, maxBytes))),
    readJson: (path: string) =>
      captureStorage(async (): Promise<unknown> =>
        JSON.parse(await readFile(path, "utf8")),
      ),
    readDraft: (path: string) => flatten(captureStorage(() => readDraft(path))),
  };
}

/** Session files: `<root>/<session>/files/<hash>`. */
function createContentBlobs(root: string) {
  const locate = locateIn(root);
  return {
    // A link costs no copy. Ubuntu lets qpdf open only names ending in .pdf,
    // and checks the name used, so a symbolic link would not do.
    lend: (sessionId: string, hash: string, path: string) =>
      captureStorage(() => link(locate(sessionId, hash), path).then(done)),
    keep: (sessionId: string, { path, hash }: Draft) =>
      captureStorage(() => rename(path, locate(sessionId, hash)).then(done)),
    remove: (sessionId: string, hash: string) =>
      captureStorage(() =>
        rm(locate(sessionId, hash), { force: true }).then(done),
      ),
    open: (sessionId: string, hash: string) =>
      captureStorage(async () => {
        const handle = await open(locate(sessionId, hash));
        return handle.createReadStream();
      }),
  };
}

/** The `Blobs` port on the local disk, below one root directory. */
export function createDiskBlobs(root: string): Blobs {
  return {
    ...createWorkBlobs(root),
    ...createContentBlobs(root),
    readText: (path) => captureStorage(() => readFile(path, "utf8")),
    measure: () => captureStorage(() => measureDirectory(root)),
    empty: () => flatten(captureStorage(() => emptyRoot(root))),
  };
}

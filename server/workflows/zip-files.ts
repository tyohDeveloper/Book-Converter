import type { Readable } from "node:stream";
import { Zip, ZipPassThrough } from "fflate";
import type { Result } from "../../shared/result.ts";
import { uniqueNames } from "../conversion/file-name/unique-names.ts";
import { findFile } from "../session/find-file.ts";
import type { SessionState, StoredFile } from "../session/session-state.ts";
import type { Blobs } from "./ports.ts";

/** Hands over a file's content piece by piece, and what the ZIP makes of it. */
async function* writeEntry(
  source: Readable,
  entry: ZipPassThrough,
  ready: Uint8Array[],
): AsyncGenerator<Uint8Array> {
  for await (const chunk of source) {
    entry.push(chunk as Buffer);
    yield* ready.splice(0);
  }
  entry.push(new Uint8Array(0), true);
}

/** Writes a ZIP as it is read, so it is never whole in memory or on disk. */
async function* writeZip(
  blobs: Blobs,
  sessionId: string,
  files: readonly StoredFile[],
): AsyncGenerator<Uint8Array> {
  const ready: Uint8Array[] = [];
  const zip = new Zip((error, chunk) => {
    if (error) throw error;
    ready.push(chunk);
  });
  const names = uniqueNames(files.map(({ name }) => name));
  for (const [index, { hash }] of files.entries()) {
    const content = await blobs.open(sessionId, hash);
    if (!content.ok) throw new Error(content.failure.message);
    const entry = new ZipPassThrough(names[index] ?? hash);
    zip.add(entry);
    yield* writeEntry(content.value, entry, ready);
  }
  zip.end();
  yield* ready.splice(0);
}

/** Puts the chosen files in one ZIP, in the order given. */
export function zipFiles(
  blobs: Blobs,
  state: SessionState,
  fileIds: readonly string[],
): Result<AsyncIterable<Uint8Array>> {
  const files: StoredFile[] = [];
  for (const id of fileIds) {
    const file = findFile(state, id);
    if (!file.ok) return file;
    files.push(file.value);
  }
  return { ok: true, value: writeZip(blobs, state.id, files) };
}

import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import type { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { Result } from "../../shared/result.ts";
import type { Draft } from "../workflows/ports.ts";

const headBytes = 1024;

/** Passes chunks through up to the limit, recording what went by. */
function createMeter(maxBytes: number) {
  const hash = createHash("sha256");
  const seen = { bytes: 0, head: "" };
  async function* pass(chunks: AsyncIterable<Buffer>) {
    for await (const chunk of chunks) {
      seen.bytes += chunk.length;
      if (seen.bytes > maxBytes) return;
      const missing = headBytes - seen.head.length;
      seen.head += chunk.toString("latin1", 0, Math.max(0, missing));
      hash.update(chunk);
      yield chunk;
    }
  }
  return { pass, finish: () => ({ ...seen, hash: hash.digest("hex") }) };
}

/** Writes a stream to disk, hashing it, and stops at the size limit. */
export async function writeDraft(
  source: Readable,
  path: string,
  maxBytes: number,
): Promise<Result<Draft>> {
  const meter = createMeter(maxBytes);
  await pipeline(source, meter.pass, createWriteStream(path));
  const { bytes, head, hash } = meter.finish();
  if (bytes <= maxBytes)
    return { ok: true, value: { path, bytes, hash, head } };
  const megabytes = String(Math.floor(maxBytes / 1024 / 1024));
  const message = `Files can be up to ${megabytes} MB.`;
  return { ok: false, failure: { code: "file-too-large", message } };
}

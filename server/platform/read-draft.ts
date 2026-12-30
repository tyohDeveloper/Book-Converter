import { createReadStream } from "node:fs";
import { createHash } from "node:crypto";
import type { Result } from "../../shared/result.ts";
import type { Draft } from "../workflows/ports.ts";

/** Measures and hashes a file that a program wrote. */
export async function readDraft(path: string): Promise<Result<Draft>> {
  const hash = createHash("sha256");
  let bytes = 0;
  for await (const chunk of createReadStream(path) as AsyncIterable<Buffer>) {
    bytes += chunk.length;
    hash.update(chunk);
  }
  return {
    ok: true,
    value: { path, bytes, hash: hash.digest("hex"), head: "" },
  };
}

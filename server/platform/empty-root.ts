import { readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import type { Result } from "../../shared/result.ts";

/** Deletes everything it can, then reports whether anything is left. */
export async function emptyRoot(root: string): Promise<Result<null>> {
  const names = await readdir(root);
  const removals = names.map((name) =>
    rm(join(root, name), { recursive: true, force: true }),
  );
  const outcomes = await Promise.allSettled(removals);
  const failed = outcomes.filter(({ status }) => status === "rejected").length;
  if (failed === 0) return { ok: true, value: null };
  const message = "Some temporary files could not be deleted. Try again.";
  return { ok: false, failure: { code: "storage-failed", message } };
}

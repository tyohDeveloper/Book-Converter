import { lstat, readdir } from "node:fs/promises";
import { join } from "node:path";

/** Adds up the size of every file below a directory. */
export async function measureDirectory(root: string): Promise<number> {
  const entries = await readdir(root, { recursive: true });
  let bytes = 0;
  for (const entry of entries) {
    const details = await lstat(join(root, entry)).catch(() => null);
    if (details?.isFile()) bytes += details.size;
  }
  return bytes;
}

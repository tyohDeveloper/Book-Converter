import { lstat, mkdir, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { getuid } from "node:process";

/** Creates the private root and deletes everything a previous run left. */
export async function prepareRoot(root: string): Promise<void> {
  await mkdir(root, { recursive: true, mode: 0o700 });
  const details = await lstat(root);
  const isOwn = getuid === undefined || details.uid === getuid();
  if (!details.isDirectory() || !isOwn) {
    throw new Error(`${root} is not a directory owned by this user`);
  }
  for (const name of await readdir(root)) {
    await rm(join(root, name), { recursive: true, force: true });
  }
}

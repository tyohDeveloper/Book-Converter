import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

type Source = Readonly<{ url: string; sha256: string }>;

/** Fetches a file once, checks its hash and returns its local path. */
export async function fetchSource({ url, sha256 }: Source): Promise<string> {
  const path = join(import.meta.dirname, "../../.books", sha256);
  const kept = await readFile(path).catch(() => null);
  if (kept) return path;
  const content = Buffer.from(await (await fetch(url)).arrayBuffer());
  const actual = createHash("sha256").update(content).digest("hex");
  if (actual !== sha256) throw new Error(`${url} has changed`);
  await mkdir(join(path, ".."), { recursive: true });
  await writeFile(path, content);
  return path;
}

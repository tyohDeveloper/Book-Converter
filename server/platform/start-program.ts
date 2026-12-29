import { spawn, type ChildProcessByStdio } from "node:child_process";
import { env } from "node:process";
import type { Readable } from "node:stream";

/**
 * Starts a program in its own process group, so its helpers stop with it.
 * Its home and temporary directory are the work directory, which is deleted.
 */
export function startProgram(
  program: string,
  args: readonly string[],
  cwd: string,
): ChildProcessByStdio<null, null, Readable> {
  return spawn(program, args, {
    cwd,
    detached: true,
    env: { PATH: env["PATH"], HOME: cwd, TMPDIR: cwd, LANG: "C.UTF-8" },
    stdio: ["ignore", "ignore", "pipe"],
  });
}

import type { ChildProcessByStdio } from "node:child_process";
import type { Readable } from "node:stream";

export type Exit = Readonly<{
  /** Null when the program was killed or never started. */
  code: number | null;
  hasStarted: boolean;
  details: string;
}>;

/** Resolves when the program ends, with the last of what it reported. */
export function waitForExit(
  child: ChildProcessByStdio<null, null, Readable>,
): Promise<Exit> {
  return new Promise((resolve) => {
    let details = "";
    child.stderr.on("data", (chunk: Buffer) => {
      details = (details + chunk.toString()).slice(-2000);
    });
    child.on("error", ({ message }) => {
      resolve({ code: null, hasStarted: false, details: message });
    });
    child.on("close", (code) => {
      resolve({ code, hasStarted: true, details });
    });
  });
}

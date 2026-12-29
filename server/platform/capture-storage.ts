import type { Result } from "../../shared/result.ts";

/** Turns a file system error into a value at the port boundary (C-17). */
export async function captureStorage<T>(
  action: () => Promise<T>,
): Promise<Result<T>> {
  try {
    return { ok: true, value: await action() };
  } catch (error) {
    console.error("storage:", error instanceof Error ? error.message : error);
    const message = "The server could not read or write its temporary files.";
    return { ok: false, failure: { code: "storage-failed", message } };
  }
}

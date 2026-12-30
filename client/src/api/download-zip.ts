import { sessionKey } from "../session/session-key.ts";
import { saveContent } from "./save-content.ts";

/** Fetches several files as one ZIP, then saves it. */
export async function downloadZip(
  fileIds: readonly string[],
): Promise<boolean> {
  const headers = {
    "Content-Type": "application/json",
    "X-Session-Id": sessionKey.read(),
  };
  const body = JSON.stringify({ fileIds });
  const init = { method: "POST", headers, body };
  const response = await fetch("/api/download", init).catch(() => null);
  return saveContent(response, "Book files.zip");
}

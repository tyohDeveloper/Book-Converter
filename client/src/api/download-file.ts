import type { FileView } from "../../../shared/session-view-schema.ts";
import { sessionKey } from "../session/session-key.ts";
import { saveContent } from "./save-content.ts";

/** Fetches with the session header, then saves; no identifier in a URL. */
export async function downloadFile(file: FileView): Promise<boolean> {
  const headers = { "X-Session-Id": sessionKey.read() };
  const response = await fetch(`/api/files/${file.id}`, { headers }).catch(
    () => null,
  );
  return saveContent(response, file.name);
}

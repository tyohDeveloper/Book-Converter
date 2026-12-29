import type { FileView } from "../../../shared/session-view-schema.ts";
import { sessionKey } from "../session/session-key.ts";

/** Fetches with the session header, then saves; no identifier in a URL. */
export async function downloadFile(file: FileView): Promise<boolean> {
  const headers = { "X-Session-Id": sessionKey.read() };
  const response = await fetch(`/api/files/${file.id}`, { headers }).catch(
    () => null,
  );
  const content = response?.ok ? await response.blob().catch(() => null) : null;
  if (!content) return false;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(content);
  link.download = file.name;
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(link.href);
  }, 60_000);
  return true;
}

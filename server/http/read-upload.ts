import type { Request } from "express";
import type { Result } from "../../shared/result.ts";
import type { Upload } from "../workflows/receive-upload.ts";

function decodeName(encoded: string): string | null {
  try {
    return decodeURIComponent(encoded);
  } catch {
    return null;
  }
}

/** The file name travels percent-encoded, because headers are Latin-1. */
export function readUpload(
  request: Request,
  sessionId: string,
): Result<Upload> {
  const name = decodeName(request.get("X-File-Name") ?? "");
  if (name) return { ok: true, value: { sessionId, name, content: request } };
  const message = "The upload has no usable file name.";
  return { ok: false, failure: { code: "invalid-request", message } };
}

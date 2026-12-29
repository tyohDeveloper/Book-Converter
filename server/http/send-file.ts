import { pipeline } from "node:stream/promises";
import type { Request, Response } from "express";
import { findFile } from "../session/find-file.ts";
import type { Workspace } from "../workflows/workspace.ts";
import { readScope } from "./read-scope.ts";
import { sendResult } from "./send-result.ts";

/** Sends content as an opaque download, so uploaded HTML never runs here. */
export async function sendFile(
  workspace: Workspace,
  request: Request<{ fileId: string }>,
  response: Response,
): Promise<void> {
  const scoped = readScope(workspace, request);
  const file = scoped.ok
    ? findFile(scoped.value, request.params.fileId)
    : scoped;
  if (!scoped.ok || !file.ok) {
    sendResult(response, file);
    return;
  }
  const content = await workspace.blobs.open(scoped.value.id, file.value.hash);
  if (!content.ok) {
    sendResult(response, content);
    return;
  }
  response.type("application/octet-stream").attachment();
  response.set("Content-Length", String(file.value.bytes));
  await pipeline(content.value, response).catch(() => null);
}

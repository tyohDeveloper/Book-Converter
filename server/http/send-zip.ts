import { pipeline } from "node:stream/promises";
import type { Request, Response } from "express";
import { downloadRequestSchema } from "../../shared/download-request-schema.ts";
import { zipFiles } from "../workflows/zip-files.ts";
import type { Workspace } from "../workflows/workspace.ts";
import { readBody } from "./read-body.ts";
import { readScope } from "./read-scope.ts";
import { sendResult } from "./send-result.ts";

/** Sends several files as one ZIP. */
export async function sendZip(
  workspace: Workspace,
  request: Request,
  response: Response,
): Promise<void> {
  const scoped = readScope(workspace, request);
  const body = scoped.ok ? readBody(request, downloadRequestSchema) : scoped;
  if (!scoped.ok || !body.ok) {
    sendResult(response, body);
    return;
  }
  const { fileIds } = body.value;
  const zip = zipFiles(workspace.blobs, scoped.value, fileIds);
  if (!zip.ok) {
    sendResult(response, zip);
    return;
  }
  response.type("application/zip").attachment();
  await pipeline(zip.value, response).catch(() => null);
}

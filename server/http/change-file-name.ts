import type { Request, Response } from "express";
import { renameFileSchema } from "../../shared/rename-file-schema.ts";
import { cleanFileName } from "../conversion/file-name/clean-file-name.ts";
import { findFile } from "../session/find-file.ts";
import { renameFile } from "../session/rename-file.ts";
import type { Workspace } from "../workflows/workspace.ts";
import { readBody } from "./read-body.ts";
import { readScope } from "./read-scope.ts";
import { sendSession } from "./send-session.ts";

export function changeFileName(
  workspace: Workspace,
  request: Request<{ fileId: string }>,
  response: Response,
): void {
  const { fileId } = request.params;
  const scoped = readScope(workspace, request);
  const file = scoped.ok ? findFile(scoped.value, fileId) : scoped;
  const body = file.ok ? readBody(request, renameFileSchema) : file;
  if (body.ok) {
    const name = cleanFileName(body.value.name);
    workspace.session.update((state) => renameFile(state, fileId, name));
  }
  sendSession(workspace, request, response, body);
}

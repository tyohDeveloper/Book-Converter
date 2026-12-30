import type { Router } from "express";
import { deleteFile } from "../workflows/delete-file.ts";
import { receiveUpload } from "../workflows/receive-upload.ts";
import type { Workspace } from "../workflows/workspace.ts";
import { addDownloadRoutes } from "./add-download-routes.ts";
import { changeFileName } from "./change-file-name.ts";
import { readScope } from "./read-scope.ts";
import { readUpload } from "./read-upload.ts";
import { sendSession } from "./send-session.ts";

export function addFileRoutes(router: Router, workspace: Workspace) {
  addDownloadRoutes(router, workspace);
  router.post("/files", async (request, response) => {
    const scoped = readScope(workspace, request);
    const upload = scoped.ok ? readUpload(request, scoped.value.id) : scoped;
    const stored = upload.ok
      ? await receiveUpload(workspace, upload.value)
      : upload;
    sendSession(workspace, request, response, stored);
  });
  router.patch("/files/:fileId", (request, response) => {
    changeFileName(workspace, request, response);
  });
  router.delete("/files/:fileId", async (request, response) => {
    const id = request.get("X-Session-Id") ?? "";
    const deleted = await deleteFile(workspace, id, request.params.fileId);
    sendSession(workspace, request, response, deleted);
  });
}

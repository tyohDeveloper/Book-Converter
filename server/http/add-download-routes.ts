import type { Router } from "express";
import type { Workspace } from "../workflows/workspace.ts";
import { sendFile } from "./send-file.ts";
import { sendZip } from "./send-zip.ts";

export function addDownloadRoutes(router: Router, workspace: Workspace) {
  router.get("/files/:fileId", (request, response) =>
    sendFile(workspace, request, response),
  );
  router.post("/download", (request, response) =>
    sendZip(workspace, request, response),
  );
}

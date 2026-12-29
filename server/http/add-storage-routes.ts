import type { Router } from "express";
import { cleanUpFiles } from "../workflows/clean-up-files.ts";
import type { WorkspaceWithJobs } from "../workflows/workspace.ts";
import { readScope } from "./read-scope.ts";
import { sendResult } from "./send-result.ts";
import { sendSession } from "./send-session.ts";

export function addStorageRoutes(router: Router, workspace: WorkspaceWithJobs) {
  router.get("/storage", async (request, response) => {
    const scoped = readScope(workspace, request);
    const used = scoped.ok ? await workspace.blobs.measure() : scoped;
    const view = used.ok ? { bytes: used.value } : null;
    sendResult(response, used.ok ? { ok: true, value: view } : used);
  });
  router.post("/cleanup", async (request, response) => {
    const scoped = readScope(workspace, request);
    const cleaned = scoped.ok ? await cleanUpFiles(workspace) : scoped;
    sendSession(workspace, request, response, cleaned);
  });
}

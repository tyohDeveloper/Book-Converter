import type { Router } from "express";
import { jobRequestsSchema } from "../../shared/job-request-schema.ts";
import { shrinkUpload } from "../workflows/shrink-upload.ts";
import { startJob } from "../workflows/start-job.ts";
import type { WorkspaceWithJobs } from "../workflows/workspace.ts";
import { readBody } from "./read-body.ts";
import { readScope } from "./read-scope.ts";
import { readUpload } from "./read-upload.ts";
import { sendSession } from "./send-session.ts";

export function addJobRoutes(router: Router, workspace: WorkspaceWithJobs) {
  router.post("/job", (request, response) => {
    const id = request.get("X-Session-Id") ?? "";
    const body = readBody(request, jobRequestsSchema);
    const started = body.ok ? startJob(workspace, id, body.value) : body;
    sendSession(workspace, request, response, started);
  });
  router.post("/shrink", async (request, response) => {
    const scoped = readScope(workspace, request);
    const upload = scoped.ok ? readUpload(request, scoped.value.id) : scoped;
    const started = upload.ok
      ? await shrinkUpload(workspace, upload.value)
      : upload;
    sendSession(workspace, request, response, started);
  });
  router.delete("/job", async (request, response) => {
    const scoped = readScope(workspace, request);
    if (scoped.ok) await workspace.jobs.cancel();
    sendSession(workspace, request, response, scoped);
  });
}

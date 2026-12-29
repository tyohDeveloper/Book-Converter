import type { Router } from "express";
import { jobRequestSchema } from "../../shared/job-request-schema.ts";
import { startJob } from "../workflows/start-job.ts";
import type { WorkspaceWithJobs } from "../workflows/workspace.ts";
import { readBody } from "./read-body.ts";
import { readScope } from "./read-scope.ts";
import { sendSession } from "./send-session.ts";

export function addJobRoutes(router: Router, workspace: WorkspaceWithJobs) {
  router.post("/job", (request, response) => {
    const id = request.get("X-Session-Id") ?? "";
    const body = readBody(request, jobRequestSchema);
    const started = body.ok ? startJob(workspace, id, body.value) : body;
    sendSession(workspace, request, response, started);
  });
  router.delete("/job", async (request, response) => {
    const scoped = readScope(workspace, request);
    if (scoped.ok) await workspace.jobs.cancel();
    sendSession(workspace, request, response, scoped);
  });
}

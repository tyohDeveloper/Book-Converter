import type { Router } from "express";
import { startSessionSchema } from "../../shared/start-session-schema.ts";
import { openSession } from "../workflows/open-session.ts";
import type { WorkspaceWithJobs } from "../workflows/workspace.ts";
import { readBody } from "./read-body.ts";
import { sendResult } from "./send-result.ts";
import { sendSession } from "./send-session.ts";

export function addSessionRoutes(router: Router, workspace: WorkspaceWithJobs) {
  router.post("/session", async (request, response) => {
    const body = readBody(request, startSessionSchema);
    const opened = body.ok
      ? await openSession(workspace, body.value.takeOver)
      : body;
    const value = opened.ok ? { sessionId: opened.value } : null;
    sendResult(response, opened.ok ? { ok: true, value } : opened);
  });
  router.get("/session", (request, response) => {
    sendSession(workspace, request, response, { ok: true, value: null });
  });
}

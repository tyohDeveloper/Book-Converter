import type { Request, Response } from "express";
import type { Result } from "../../shared/result.ts";
import { toSessionView } from "../session/to-session-view.ts";
import type { Workspace } from "../workflows/workspace.ts";
import { readScope } from "./read-scope.ts";
import { sendResult } from "./send-result.ts";

/** Answers a change with the session as it now stands, or the failure. */
export function sendSession(
  workspace: Workspace,
  request: Request,
  response: Response,
  outcome: Result<unknown>,
): void {
  const scoped = outcome.ok ? readScope(workspace, request) : outcome;
  if (!scoped.ok) {
    sendResult(response, scoped);
    return;
  }
  sendResult(response, { ok: true, value: toSessionView(scoped.value) });
}

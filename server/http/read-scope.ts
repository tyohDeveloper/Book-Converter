import type { Request } from "express";
import type { Result } from "../../shared/result.ts";
import { scopeSession } from "../session/scope-session.ts";
import type { SessionState } from "../session/session-state.ts";
import type { Workspace } from "../workflows/workspace.ts";

/** Reads the session a request belongs to from its header, never its URL. */
export function readScope(
  { session }: Workspace,
  request: Request,
): Result<SessionState> {
  return scopeSession(session.current(), request.get("X-Session-Id"));
}

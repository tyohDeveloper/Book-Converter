import express, { type Express } from "express";
import type { WorkspaceWithJobs } from "../workflows/workspace.ts";
import { addFileRoutes } from "./add-file-routes.ts";
import { addJobRoutes } from "./add-job-routes.ts";
import { addSessionRoutes } from "./add-session-routes.ts";
import { addStorageRoutes } from "./add-storage-routes.ts";
import { handleError } from "./handle-error.ts";
import { setSecurityHeaders } from "./set-security-headers.ts";

/** Requests wait for `ready`, so none runs before startup cleanup ends. */
export function createApp(
  workspace: WorkspaceWithJobs,
  ready: Promise<unknown>,
  clientDirectory: string,
): Express {
  const app = express().disable("x-powered-by");
  const api = express.Router();
  api.use(express.json({ limit: "100kb" }));
  addSessionRoutes(api, workspace);
  addStorageRoutes(api, workspace);
  addFileRoutes(api, workspace);
  addJobRoutes(api, workspace);
  app.use(async (_request, _response, next) => {
    await ready;
    next();
  });
  app.use(setSecurityHeaders);
  app.use("/api", api);
  app.use(express.static(clientDirectory));
  app.use(handleError);
  return app;
}

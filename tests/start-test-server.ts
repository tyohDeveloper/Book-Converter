import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server/http/create-app.ts";
import { createDiskBlobs } from "../server/platform/create-disk-blobs.ts";
import { createProgramRunner } from "../server/platform/create-program-runner.ts";
import type { Programs } from "../server/workflows/ports.ts";
import { createWorkspace } from "../server/workflows/create-workspace.ts";
import type { SessionView } from "../shared/session-view-schema.ts";

const limits = {
  maxFileBytes: 20_000,
  maxShrinkBytes: 200_000,
  maxSessionBytes: 30_000,
  jobTimeoutMs: 60_000,
};

/** The real application on a free port with its own temporary directory. */
export async function startTestServer(
  programs: Programs = createProgramRunner(),
) {
  const root = await mkdtemp(join(tmpdir(), "book-converter-test-"));
  const blobs = createDiskBlobs(root);
  const outside = { blobs, programs, newId: randomUUID, limits };
  const app = createApp(createWorkspace(outside), Promise.resolve(), root);
  const server = createServer(app).listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  const port = typeof address === "object" ? (address?.port ?? 0) : 0;
  let sessionId = "";
  const call = async (method: string, path: string, body?: unknown) => {
    const isRaw = Buffer.isBuffer(body);
    const headers = {
      "X-Session-Id": sessionId,
      "Content-Type": isRaw ? "application/octet-stream" : "application/json",
      "X-File-Name": encodeURIComponent(path.split("?")[1] ?? ""),
    };
    const payload = isRaw ? new Uint8Array(body) : JSON.stringify(body);
    const url = `http://127.0.0.1:${String(port)}/api/${path}`;
    const init = method === "GET" ? {} : { body: payload };
    return fetch(url, { method, headers, ...init });
  };
  const view = async (response: Promise<Response>) =>
    (await (await response).json()) as SessionView;
  return {
    root,
    call,
    view,
    open: async (takeOver = false) => {
      const response = await call("POST", "session", { takeOver });
      const body = (await response.json()) as { sessionId?: string };
      if (body.sessionId) sessionId = body.sessionId;
      return response.status;
    },
    getSessionId: () => sessionId,
    setSessionId: (id: string) => {
      sessionId = id;
    },
    finishJob: async () => {
      for (;;) {
        const session = await view(call("GET", "session"));
        if (session.job?.status !== "running") return session;
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
    },
    stop: async () => {
      server.closeAllConnections();
      server.close();
      await rm(root, { recursive: true, force: true });
    },
  };
}

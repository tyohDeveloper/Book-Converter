import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { join } from "node:path";
import { env } from "node:process";
import { z } from "zod";
import limitsData from "../data/limits.json" with { type: "json" };
import { createApp } from "./http/create-app.ts";
import { createDiskBlobs } from "./platform/create-disk-blobs.ts";
import { createProgramRunner } from "./platform/create-program-runner.ts";
import { prepareRoot } from "./platform/prepare-root.ts";
import { settingsSchema } from "./platform/settings-schema.ts";
import { createWorkspace } from "./workflows/create-workspace.ts";

const limitsSchema = z.object({
  schemaVersion: z.literal(1),
  maxFileBytes: z.int().positive(),
  maxShrinkBytes: z.int().positive(),
  maxSessionBytes: z.int().positive(),
  jobTimeoutMs: z.int().positive(),
});

const settings = settingsSchema.parse(env);
const root = settings.BOOK_CONVERTER_TEMP;
const workspace = createWorkspace({
  blobs: createDiskBlobs(root),
  programs: createProgramRunner(),
  newId: randomUUID,
  limits: limitsSchema.parse(limitsData),
});

// The port is taken first: a second copy exits here, before it can delete
// the running copy's files. Requests wait until the old files are gone.
const ready = Promise.withResolvers<null>();
const client = join(import.meta.dirname, "../dist");
const server = createServer(createApp(workspace, ready.promise, client));
server.listen(settings.PORT, settings.HOST);
await once(server, "listening");
await prepareRoot(root);
ready.resolve(null);
const address = server.address();
const port = typeof address === "object" ? address?.port : address;
console.log(`Book Converter: http://${settings.HOST}:${String(port)}`);

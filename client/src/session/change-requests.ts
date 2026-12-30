import type { JobRequest } from "../../../shared/job-request-schema.ts";
import {
  sessionViewSchema,
  type FileView,
} from "../../../shared/session-view-schema.ts";
import { requestServer } from "../api/request-server.ts";
import { sendJson } from "../api/send-json.ts";

const remove = (path: string) =>
  requestServer(path, sessionViewSchema, { method: "DELETE" });

const send = (path: string, file: File) => {
  const headers = {
    "Content-Type": "application/octet-stream",
    "X-File-Name": encodeURIComponent(file.name),
  };
  const init = { method: "POST", headers, body: file };
  return requestServer(path, sessionViewSchema, init);
};

/** Each change the server accepts; every one answers with the new session. */
export const changeRequests = {
  upload: (file: File) => send("files", file),
  shrink: (file: File) => send("shrink", file),
  deleteFile: (file: FileView) => remove(`files/${file.id}`),
  startJob: (request: JobRequest | readonly JobRequest[]) =>
    sendJson("POST", "job", sessionViewSchema, request),
  cancelJob: () => remove("job"),
  cleanUp: () => sendJson("POST", "cleanup", sessionViewSchema, {}),
} as const;

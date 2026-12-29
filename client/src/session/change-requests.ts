import type { JobRequest } from "../../../shared/job-request-schema.ts";
import {
  sessionViewSchema,
  type FileView,
} from "../../../shared/session-view-schema.ts";
import { requestServer } from "../api/request-server.ts";
import { sendJson } from "../api/send-json.ts";

const remove = (path: string) =>
  requestServer(path, sessionViewSchema, { method: "DELETE" });

/** Each change the server accepts; every one answers with the new session. */
export const changeRequests = {
  upload: (file: File) => {
    const headers = {
      "Content-Type": "application/octet-stream",
      "X-File-Name": encodeURIComponent(file.name),
    };
    const init = { method: "POST", headers, body: file };
    return requestServer("files", sessionViewSchema, init);
  },
  deleteFile: (file: FileView) => remove(`files/${file.id}`),
  startJob: (request: JobRequest) =>
    sendJson("POST", "job", sessionViewSchema, request),
  cancelJob: () => remove("job"),
  cleanUp: () => sendJson("POST", "cleanup", sessionViewSchema, {}),
} as const;

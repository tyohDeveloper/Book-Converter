import type { JobRequest } from "../../../shared/job-request-schema.ts";
import { cleanFileName } from "./clean-file-name.ts";

/** Names a job's PDF from the request and its first input. */
export function nameOutput(request: JobRequest, firstInput: string): string {
  if (request.operation === "compress") {
    return `${firstInput.replace(/\.pdf$/i, "")}-compressed.pdf`;
  }
  const name = cleanFileName(request.name);
  return /\.pdf$/i.test(name) ? name : `${name}.pdf`;
}

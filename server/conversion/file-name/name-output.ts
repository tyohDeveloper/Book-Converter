import type { JobRequest } from "../../../shared/job-request-schema.ts";
import { cleanFileName } from "./clean-file-name.ts";

/** Names a job's output from the request and its first input. */
export function nameOutput(request: JobRequest, firstInput: string): string {
  const base = firstInput.replace(/\.(?:pdf|docx|epub|x?html?)$/i, "");
  if (request.operation === "compress") return `${base}-compressed.pdf`;
  if (request.operation === "make-epub") return `${base}.epub`;
  if (request.operation !== "combine") return `${base}.html`;
  const name = cleanFileName(request.name);
  return /\.pdf$/i.test(name) ? name : `${name}.pdf`;
}

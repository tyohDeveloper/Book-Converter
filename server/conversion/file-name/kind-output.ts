import type { JobRequest } from "../../../shared/job-request-schema.ts";

/** The kind of file a job makes. */
export function kindOutput(
  operation: JobRequest["operation"],
): "html" | "epub" | "pdf" {
  if (operation === "html-to-epub") return "epub";
  return operation.endsWith("-to-html") ? "html" : "pdf";
}

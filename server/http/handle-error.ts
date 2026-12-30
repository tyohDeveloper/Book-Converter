import type { ErrorRequestHandler } from "express";
import { sendResult } from "./send-result.ts";

function isClientError(error: unknown): boolean {
  const status =
    typeof error === "object" && error !== null && "status" in error
      ? error.status
      : 500;
  return typeof status === "number" && status < 500;
}

/** The last stop for errors that no route turned into a result. */
export const handleError: ErrorRequestHandler = (
  error,
  _request,
  response,
  next,
) => {
  if (response.headersSent) {
    next(error);
  } else if (isClientError(error)) {
    const message = "The request could not be read.";
    const failure = { code: "invalid-request", message } as const;
    sendResult(response, { ok: false, failure });
  } else {
    console.error("request:", error instanceof Error ? error.stack : error);
    const message = "The server ran into a problem.";
    const failure = { code: "storage-failed", message } as const;
    sendResult(response, { ok: false, failure });
  }
};

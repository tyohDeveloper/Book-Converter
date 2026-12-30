import type { FailureCode } from "../../shared/result.ts";

const statuses: Readonly<Record<FailureCode, number>> = {
  "session-ended": 410,
  "in-use": 409,
  "not-found": 404,
  "invalid-request": 400,
  "unsupported-file": 415,
  "file-too-large": 413,
  "session-full": 413,
  "job-running": 409,
  "conversion-failed": 422,
  cancelled: 409,
  "storage-failed": 500,
};

export function statusFor(code: FailureCode): number {
  return statuses[code];
}

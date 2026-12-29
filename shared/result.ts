/** Failure codes that cross role boundaries and reach the client (C-17). */
export type FailureCode =
  | "session-ended"
  | "in-use"
  | "not-found"
  | "invalid-request"
  | "unsupported-file"
  | "file-too-large"
  | "session-full"
  | "job-running"
  | "conversion-failed"
  | "cancelled"
  | "storage-failed";

export type Failure = Readonly<{ code: FailureCode; message: string }>;

export type Result<T> =
  Readonly<{ ok: true; value: T }> | Readonly<{ ok: false; failure: Failure }>;

import type { Readable } from "node:stream";
import type { ProgramPlan } from "../conversion/pdf/plan-pdf-program.ts";
import type { Result } from "../../shared/result.ts";

/** Content written to a work directory and not yet part of the session. */
export type Draft = Readonly<{
  path: string;
  bytes: number;
  hash: string;
  /** The first bytes as Latin-1 text, for checking the file type. */
  head: string;
}>;

/** The `Blobs` port: files under the application's temporary directory. */
export type Blobs = Readonly<{
  createWorkDirectory: (sessionId: string) => Promise<Result<string>>;
  removeWorkDirectory: (path: string) => Promise<Result<null>>;
  writeDraft: (
    source: Readable,
    path: string,
    maxBytes: number,
  ) => Promise<Result<Draft>>;
  readDraft: (path: string) => Promise<Result<Draft>>;
  readText: (path: string) => Promise<Result<string>>;
  readJson: (path: string) => Promise<Result<unknown>>;
  keep: (sessionId: string, draft: Draft) => Promise<Result<null>>;
  remove: (sessionId: string, hash: string) => Promise<Result<null>>;
  /** Gives a job a session file under a name its program accepts. */
  lend: (
    sessionId: string,
    hash: string,
    path: string,
  ) => Promise<Result<null>>;
  open: (sessionId: string, hash: string) => Promise<Result<Readable>>;
  measure: () => Promise<Result<number>>;
  empty: () => Promise<Result<null>>;
}>;

/** Runs an external program inside a work directory. */
export type Programs = Readonly<{
  run: (
    plan: ProgramPlan,
    workDirectory: string,
    signal: AbortSignal,
  ) => Promise<Result<null>>;
}>;

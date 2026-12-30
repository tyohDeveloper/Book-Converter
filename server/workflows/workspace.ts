import type { SessionHolder } from "../session/create-session-holder.ts";
import type { JobRunner } from "./create-job-runner.ts";
import type { SerialQueue } from "./create-serial-queue.ts";
import type { Blobs, Programs } from "./ports.ts";

type Limits = Readonly<{
  maxFileBytes: number;
  /** For a PDF that is only shrunk, and so not kept. */
  maxShrinkBytes: number;
  maxSessionBytes: number;
  jobTimeoutMs: number;
}>;

/** What every workflow needs, passed in so tests can substitute it. */
export type Workspace = Readonly<{
  session: SessionHolder;
  blobs: Blobs;
  programs: Programs;
  /** Runs changes to stored files one at a time. */
  storage: SerialQueue;
  newId: () => string;
  limits: Limits;
}>;

export type WorkspaceWithJobs = Workspace & Readonly<{ jobs: JobRunner }>;

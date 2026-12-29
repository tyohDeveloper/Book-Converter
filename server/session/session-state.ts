import type { FileView, JobView } from "../../shared/session-view-schema.ts";

/** A file the session holds; `hash` names its content on disk. */
export type StoredFile = FileView & Readonly<{ hash: string }>;

export type SessionState = Readonly<{
  id: string;
  files: readonly StoredFile[];
  job: JobView | null;
}>;

import { describe, expect, test } from "vitest";
import { appendFile } from "./append-file.ts";
import { beginJob } from "./begin-job.ts";
import { checkQuota } from "./check-quota.ts";
import { clearSession } from "./clear-session.ts";
import { finishJob } from "./finish-job.ts";
import { findFile } from "./find-file.ts";
import { holdsContent } from "./holds-content.ts";
import { removeFile } from "./remove-file.ts";
import { renameFile } from "./rename-file.ts";
import { scopeSession } from "./scope-session.ts";
import { selectJobInputs } from "./select-job-inputs.ts";
import type { SessionState, StoredFile } from "./session-state.ts";
import { startSession } from "./start-session.ts";
import { toSessionView } from "./to-session-view.ts";

const file = (id: string, more: Partial<StoredFile> = {}): StoredFile => ({
  id,
  name: `${id}.pdf`,
  kind: "pdf",
  bytes: 10,
  origin: "upload",
  hash: `hash-${id}`,
  ...more,
});
const empty: SessionState = { id: "s1", files: [], job: null };
const two = { ...empty, files: [file("a"), file("b")] };
const codeOf = (result: { ok: boolean }) =>
  "failure" in result ? (result.failure as { code: string }).code : "ok";

describe("scope-session (C-10)", () => {
  test("only the live session's identifier is accepted", () => {
    expect(codeOf(scopeSession(two, "s1"))).toBe("ok");
    expect(codeOf(scopeSession(two, "s2"))).toBe("session-ended");
    expect(codeOf(scopeSession(two, undefined))).toBe("session-ended");
    expect(codeOf(scopeSession(null, "s1"))).toBe("session-ended");
  });
  test("the client never sees the identifier or content hashes", () => {
    expect(JSON.stringify(toSessionView(two))).not.toMatch(/s1|hash/);
  });
});

describe("starting a session", () => {
  test("a session holding files is protected unless taken over", () => {
    expect(codeOf(startSession(two, "s2", false))).toBe("in-use");
    expect(startSession(two, "s2", true)).toEqual({
      ok: true,
      value: { id: "s2", files: [], job: null },
    });
  });
  test("an empty session is replaced without asking", () => {
    expect(codeOf(startSession(empty, "s2", false))).toBe("ok");
    expect(codeOf(startSession(null, "s2", false))).toBe("ok");
  });
  test("a session with a running conversion is protected", () => {
    const begun = beginJob(empty, "j1", "combine");
    const state = begun.ok ? begun.value : null;
    expect(codeOf(startSession(state, "s2", false))).toBe("in-use");
  });
});

describe("scope-file (C-10)", () => {
  test("finds only files in the session", () => {
    expect(codeOf(findFile(two, "a"))).toBe("ok");
    expect(codeOf(findFile(two, "z"))).toBe("not-found");
  });
  test("adds, renames, removes and clears", () => {
    expect(appendFile(empty, file("a")).files).toHaveLength(1);
    expect(renameFile(two, "b", "new.pdf").files[1]?.name).toBe("new.pdf");
    expect(renameFile(two, "b", "new.pdf").files[0]?.name).toBe("a.pdf");
    expect(removeFile(two, "a").files.map(({ id }) => id)).toEqual(["b"]);
    expect(clearSession(two)).toEqual(empty);
  });
  test("knows when two files share content", () => {
    const shared = appendFile(two, file("c", { hash: "hash-a" }));
    expect(holdsContent(removeFile(shared, "a"), "hash-a")).toBe(true);
    expect(holdsContent(removeFile(two, "a"), "hash-a")).toBe(false);
  });
  test("allows exactly the limit and no more", () => {
    expect(codeOf(checkQuota(two, 80, 100))).toBe("ok");
    expect(codeOf(checkQuota(two, 81, 100))).toBe("session-full");
  });
});

describe("jobs", () => {
  const begun = beginJob(two, "j1", "combine");
  const running = begun.ok ? begun.value : two;
  test("one conversion runs at a time", () => {
    expect(codeOf(beginJob(running, "j2", "compress"))).toBe("job-running");
  });
  test("records success, failure and cancellation", () => {
    const outcome = (code: "cancelled" | "conversion-failed") =>
      finishJob(running, "j1", { ok: false, failure: { code, message: "m" } });
    const done = finishJob(running, "j1", { ok: true, value: "m" });
    expect(done.job?.status).toBe("succeeded");
    expect(outcome("cancelled").job?.status).toBe("cancelled");
    expect(outcome("conversion-failed").job?.status).toBe("failed");
    expect(codeOf(beginJob(done, "j2", "compress"))).toBe("ok");
  });
  test("a late outcome does not touch another job", () => {
    const late = finishJob(running, "j0", { ok: true, value: "m" });
    expect(late).toBe(running);
  });
  test("inputs keep the requested order and must be PDFs", () => {
    const state = appendFile(two, file("c", { kind: "html" }));
    const select = (fileIds: string[]) =>
      selectJobInputs(state, { operation: "combine", fileIds, name: "n" });
    const chosen = select(["b", "a"]);
    expect(chosen.ok && chosen.value.map(({ id }) => id)).toEqual(["b", "a"]);
    expect(codeOf(select(["a", "c"]))).toBe("unsupported-file");
    expect(codeOf(select(["a", "z"]))).toBe("not-found");
    const page = {
      fileIds: ["c"],
      coverId: null,
      title: "",
      author: "",
      language: "",
    };
    const make = { operation: "make-epub", ...page } as const;
    expect(codeOf(selectJobInputs(state, make))).toBe("ok");
    expect(
      codeOf(selectJobInputs(state, { ...make, fileIds: ["c", "a"] })),
    ).toBe("unsupported-file");
    expect(codeOf(selectJobInputs(state, { ...make, coverId: "a" }))).toBe(
      "unsupported-file",
    );
    const compress = { operation: "compress", fileId: "a" } as const;
    expect(codeOf(selectJobInputs(state, compress))).toBe("ok");
  });
});

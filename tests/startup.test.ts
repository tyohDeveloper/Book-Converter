// @vitest-environment node
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { env, execPath } from "node:process";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createProgramRunner } from "../server/platform/create-program-runner.ts";

let parent: string;
let root: string;
const start = (port: string) =>
  spawn(execPath, ["server/main.ts"], {
    env: { ...env, PORT: port, BOOK_CONVERTER_TEMP: parent },
    stdio: ["ignore", "pipe", "ignore"],
  });
const addLeftover = async () => {
  await mkdir(join(root, "old/files"), { recursive: true });
  await writeFile(join(root, "old/files/left"), "x");
};

beforeEach(async () => {
  parent = await mkdtemp(join(tmpdir(), "book-converter-test-"));
  root = join(parent, "book-converter-files");
  await mkdir(root);
  await writeFile(join(parent, "unrelated"), "x");
});
afterEach(() => rm(parent, { recursive: true, force: true }));

test("a restart deletes every temporary file; a second copy does not", async () => {
  await addLeftover();
  const first = start("0");
  const [line] = (await once(first.stdout, "data")) as [Buffer];
  expect(await readdir(root)).toEqual([]);
  expect(await readdir(parent)).toContain("unrelated");
  await addLeftover();
  const second = start(/:(\d+)\s*$/.exec(line.toString())?.[1] ?? "");
  const [code] = (await once(second, "exit")) as [number];
  expect(code).not.toBe(0);
  expect(await readdir(root)).toEqual(["old"]);
  first.kill();
  await once(first, "exit");
});

test("stopping a program also stops the helpers it started", async () => {
  const controller = new AbortController();
  const script = "(sleep 2; touch survived) & wait";
  const plan = {
    program: "sh" as "gs",
    args: ["-c", script],
    successCodes: [0],
  };
  const run = createProgramRunner().run(plan, root, controller.signal);
  setTimeout(() => {
    controller.abort();
  }, 200);
  expect(await run).toMatchObject({ failure: { code: "cancelled" } });
  await new Promise((resolve) => setTimeout(resolve, 2500));
  expect(await readdir(root)).toEqual([]);
});

test("the PDF reader can read only its own code and work directory", async () => {
  await writeFile(join(parent, "secret.pdf"), "x");
  const plan = {
    program: "read-pdf",
    args: [join(parent, "secret.pdf"), join(root, "out")],
    successCodes: [0],
  } as const;
  const log = vi.spyOn(console, "error").mockReturnValue();
  await createProgramRunner().run(plan, root, new AbortController().signal);
  expect(log.mock.calls.flat().join(" ")).toContain("ERR_ACCESS_DENIED");
  log.mockRestore();
});

test("a program that runs too long is reported as such", async () => {
  const plan = { program: "sleep" as "gs", args: ["5"], successCodes: [0] };
  const run = createProgramRunner().run(plan, root, AbortSignal.timeout(100));
  expect(await run).toMatchObject({
    failure: { code: "conversion-failed", message: "It took too long." },
  });
});

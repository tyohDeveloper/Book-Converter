import { expect, test } from "vitest";
import { formatBytes } from "./format-bytes.ts";
import { groupFiles } from "./group-files.ts";
import { toggleId } from "./toggle-id.ts";

test.each([
  [0, "0 bytes"],
  [1023, "1023 bytes"],
  [1024, "1 KB"],
  [104_857_600, "100 MB"],
])("formats %d bytes", (bytes, expected) => {
  expect(formatBytes(bytes)).toBe(expected);
});

test("keeps the order files were chosen in", () => {
  expect(toggleId(["b"], "a", true)).toEqual(["b", "a"]);
  expect(toggleId(["b", "a"], "b", false)).toEqual(["a"]);
});

test("groups files by kind when there is more than one", () => {
  const kinds = ["html", "pdf", "xhtml", "docx"] as const;
  const files = kinds.map((kind) => {
    const file = { id: kind, name: "", bytes: 0, origin: "upload" } as const;
    return { ...file, kind };
  });
  expect(groupFiles(files)).toEqual([
    { label: "HTML", ids: ["html", "xhtml"] },
  ]);
});

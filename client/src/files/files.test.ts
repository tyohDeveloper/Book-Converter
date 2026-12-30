import { expect, test } from "vitest";
import { formatBytes } from "./format-bytes.ts";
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

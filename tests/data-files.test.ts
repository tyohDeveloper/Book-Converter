import { expect, test } from "vitest";
import { z } from "zod";
import acceptedLicenses from "../data/accepted-licenses.json" with { type: "json" };
import fileKinds from "../data/file-kinds.json" with { type: "json" };
import limits from "../data/limits.json" with { type: "json" };
import testBooks from "../data/test-books.json" with { type: "json" };
import { fileKindSchema } from "../shared/file-kind-schema.ts";
import { testBooksSchema } from "./books/test-books-schema.ts";

test("C-14 file kinds cover every kind once, with unique extensions", () => {
  const schema = z.strictObject({
    schemaVersion: z.literal(1),
    kinds: z.array(
      z.strictObject({
        kind: fileKindSchema,
        extensions: z.array(z.string().regex(/^\.[a-z]+$/)).min(1),
        signature: z.string().min(1).nullable(),
      }),
    ),
  });
  const { kinds } = schema.parse(fileKinds);
  const extensions = kinds.flatMap((entry) => entry.extensions);
  expect(kinds.map(({ kind }) => kind).sort()).toEqual(
    [...fileKindSchema.options].sort(),
  );
  expect(new Set(extensions).size).toBe(extensions.length);
});

test("C-14 a file always fits in a session", () => {
  expect(limits.schemaVersion).toBe(1);
  expect(limits.maxShrinkBytes).toBeGreaterThanOrEqual(limits.maxFileBytes);
  expect(limits.maxFileBytes).toBeLessThanOrEqual(limits.maxSessionBytes);
});

test("C-14 each accepted license states its duties once", () => {
  const entry = z.strictObject({ id: z.string(), duties: z.string().min(1) });
  const schema = z.strictObject({
    schemaVersion: z.literal(1),
    licenses: z.array(entry),
  });
  const ids = schema.parse(acceptedLicenses).licenses.map(({ id }) => id);
  expect(new Set(ids).size).toBe(ids.length);
});

test("C-14 test books are named by address and hash", () => {
  expect(testBooksSchema.parse(testBooks).books.length).toBeGreaterThan(0);
});

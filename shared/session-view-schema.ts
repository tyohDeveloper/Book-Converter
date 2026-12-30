import { z } from "zod";
import { fileKindSchema } from "./file-kind-schema.ts";

const fileViewSchema = z
  .object({
    id: z.uuid(),
    name: z.string(),
    kind: fileKindSchema,
    bytes: z.int().nonnegative(),
    origin: z.enum(["upload", "output"]),
  })
  .readonly();

const jobViewSchema = z
  .object({
    id: z.uuid(),
    operation: z.enum([
      "combine",
      "compress",
      "pdf-to-html",
      "docx-to-html",
      "epub-to-html",
      "make-epub",
    ]),
    status: z.enum(["running", "succeeded", "failed", "cancelled"]),
    message: z.string(),
    /** How many of its parts have ended, and how many there are. */
    done: z.int().nonnegative(),
    total: z.int().positive(),
    failures: z
      .array(z.object({ name: z.string(), message: z.string() }).readonly())
      .readonly(),
  })
  .readonly();

export const sessionViewSchema = z
  .object({
    files: z.array(fileViewSchema).readonly(),
    job: jobViewSchema.nullable(),
  })
  .readonly();

export type FileView = z.infer<typeof fileViewSchema>;
export type JobView = z.infer<typeof jobViewSchema>;
export type SessionView = z.infer<typeof sessionViewSchema>;

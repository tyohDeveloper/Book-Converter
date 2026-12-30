import { z } from "zod";

const jobRequestSchema = z.discriminatedUnion("operation", [
  z.object({
    operation: z.literal("combine"),
    fileIds: z.array(z.uuid()).min(2).max(500).readonly(),
    name: z.string().trim().min(1).max(200),
  }),
  z.object({ operation: z.literal("compress"), fileId: z.uuid() }),
  z.object({ operation: z.literal("pdf-to-html"), fileId: z.uuid() }),
  z.object({ operation: z.literal("docx-to-html"), fileId: z.uuid() }),
  z.object({ operation: z.literal("epub-to-html"), fileId: z.uuid() }),
  // An empty value means "use what the file says".
  z.object({
    operation: z.literal("make-epub"),
    fileId: z.uuid(),
    coverId: z.uuid().nullable(),
    title: z.string().trim().max(500),
    author: z.string().trim().max(500),
    language: z
      .string()
      .trim()
      .regex(/^(?:[a-z]{2,3}(?:-[a-z\d]{2,8})*)?$/i),
  }),
]);

/** One job, or several that run one after another, each on files of its own. */
export const jobRequestsSchema = z.union([
  jobRequestSchema.transform((request) => [request]),
  z.array(jobRequestSchema).min(1).max(500),
]);

export type JobRequest = Readonly<z.infer<typeof jobRequestSchema>>;

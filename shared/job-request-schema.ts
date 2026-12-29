import { z } from "zod";

export const jobRequestSchema = z.discriminatedUnion("operation", [
  z.object({
    operation: z.literal("combine"),
    fileIds: z.array(z.uuid()).min(2).max(500).readonly(),
    name: z.string().trim().min(1).max(200),
  }),
  z.object({ operation: z.literal("compress"), fileId: z.uuid() }),
  z.object({ operation: z.literal("pdf-to-html"), fileId: z.uuid() }),
  z.object({ operation: z.literal("docx-to-html"), fileId: z.uuid() }),
]);

export type JobRequest = Readonly<z.infer<typeof jobRequestSchema>>;

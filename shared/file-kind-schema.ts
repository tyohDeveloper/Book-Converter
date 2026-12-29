import { z } from "zod";

export const fileKindSchema = z.enum([
  "pdf",
  "docx",
  "epub",
  "html",
  "xhtml",
  "css",
]);

export type FileKind = z.infer<typeof fileKindSchema>;

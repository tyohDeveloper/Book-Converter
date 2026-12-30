import { z } from "zod";

/** What the user says about the book. An empty value means "look in the file". */
export const epubDetailsSchema = z
  .object({ title: z.string(), author: z.string(), language: z.string() })
  .readonly();

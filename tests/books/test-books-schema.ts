import { z } from "zod";

const sourceSchema = z.strictObject({
  url: z.url(),
  sha256: z.string().regex(/^[\da-f]{64}$/),
});

export const testBooksSchema = z.strictObject({
  schemaVersion: z.literal(1),
  source: z.string(),
  books: z.array(
    z.strictObject({
      title: z.string(),
      pdf: sourceSchema,
      text: sourceSchema,
      /** The least share of long paragraphs that must come out whole. */
      minimumWhole: z.number().min(0).max(1),
    }),
  ),
});

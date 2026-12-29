import { z } from "zod";

const styleSchema = z.object({
  offset: z.int().nonnegative(),
  length: z.int().nonnegative(),
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
  script: z.enum(["sup", "sub"]).optional(),
});

const blockSchema = z.object({
  kind: z.enum([
    "body",
    "heading",
    "list-item",
    "figure",
    "table",
    "formula",
    "note",
    "image",
    "header",
    "footer",
    "page-number",
    "decoration",
    "margin",
    "other",
  ]),
  level: z.int().positive().optional(),
  text: z.string(),
  footnoteRefs: z.array(styleSchema.pick({ offset: true, length: true })),
  styles: z.array(styleSchema).default([]),
  continuesFromPrev: z.string().optional(),
  continuesOnNext: z.string().optional(),
});

/** What the PDF reader reports: each page's blocks, in reading order. */
export const pdfDocumentSchema = z.object({
  schemaVersion: z.literal(1),
  pages: z.array(z.object({ blocks: z.array(blockSchema) })),
});

export type PdfBlock = Readonly<z.infer<typeof blockSchema>>;
export type PdfDocument = Readonly<z.infer<typeof pdfDocumentSchema>>;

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
  noteId: z.string().optional(),
  footnoteRefs: z.array(
    z.object({
      id: z.string(),
      offset: z.int().nonnegative(),
      length: z.int().nonnegative(),
    }),
  ),
  /** What an image or figure looks like; the size is in points. */
  picture: z
    .object({
      png: z.base64(),
      width: z.number().positive(),
      height: z.number().positive(),
    })
    .optional(),
  styles: z.array(styleSchema).default([]),
  continuesFromPrev: z.string().optional(),
  continuesOnNext: z.string().optional(),
});

/** What the PDF reader reports: each page's blocks, in reading order. */
export const pdfDocumentSchema = z.object({
  schemaVersion: z.literal(1),
  pages: z.array(z.object({ blocks: z.array(blockSchema) })),
});

type Read = z.infer<typeof blockSchema>;
type Marker = Read["footnoteRefs"][number] & Readonly<{ link?: string }>;

/** A block; `link` ties a note and its marker together once they are matched. */
export type PdfBlock = Readonly<
  Omit<Read, "footnoteRefs"> & {
    footnoteRefs: readonly Marker[];
    link?: string;
  }
>;
export type PdfPage = Readonly<{ blocks: readonly PdfBlock[] }>;
export type PdfDocument = Readonly<{ pages: readonly PdfPage[] }>;

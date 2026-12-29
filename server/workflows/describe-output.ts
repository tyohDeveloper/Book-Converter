import { z } from "zod";
import type { JobRequest } from "../../shared/job-request-schema.ts";
import { describeShrinking } from "../conversion/pdf/describe-shrinking.ts";
import type { Blobs } from "./ports.ts";

type Output = Readonly<{ name: string; bytes: number; path: string }>;

const reportSchema = z.object({ missingPictures: z.int().nonnegative() });

/** Says what a job made, and what it had to leave out. */
export async function describeOutput(
  blobs: Blobs,
  { operation }: JobRequest,
  { name, bytes, path }: Output,
  inputBytes: number,
): Promise<string> {
  if (operation === "compress")
    return describeShrinking(name, inputBytes, bytes);
  if (operation !== "html-to-epub") return `Created ${name}.`;
  const report = await blobs.readJson(`${path}.json`);
  const parsed = reportSchema.safeParse(report.ok ? report.value : null);
  const missing = parsed.data?.missingPictures ?? 0;
  if (missing === 0) return `Created ${name}.`;
  const pictures =
    missing === 1 ? "1 picture was" : `${String(missing)} pictures were`;
  return `Created ${name}. ${pictures} left out: not inside the HTML file, or in a format EPUB does not allow.`;
}

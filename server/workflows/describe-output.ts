import { z } from "zod";
import type { JobRequest } from "../../shared/job-request-schema.ts";
import { describeShrinking } from "../conversion/pdf/describe-shrinking.ts";
import type { Blobs } from "./ports.ts";

type Output = Readonly<{ name: string; bytes: number; path: string }>;

const reportSchema = z.object({
  missingPictures: z.int().nonnegative(),
  title: z.string(),
  author: z.string(),
});

/** Why pictures are left out, for the jobs that write a report. */
const pictureLimits: Partial<Record<JobRequest["operation"], string>> = {
  "make-epub": "not inside the HTML file, or in a format EPUB does not allow",
  "epub-to-html": "not inside the EPUB, or in a format browsers may not show",
};

type Report = z.infer<typeof reportSchema>;

/** The title and author may come from the file, so the user should see them. */
function describeBook(name: string, report: Report, limits: string): string {
  const { missingPictures: missing, title, author } = report;
  const by = author === "" ? "no author" : `author “${author}”`;
  const created = `Created ${name} with title “${title}” and ${by}.`;
  if (missing === 0) return created;
  const pictures =
    missing === 1 ? "1 picture was" : `${String(missing)} pictures were`;
  return `${created} ${pictures} left out: ${limits}.`;
}

/** Says what a job made, and what it had to leave out. */
export async function describeOutput(
  blobs: Blobs,
  { operation }: JobRequest,
  { name, bytes, path }: Output,
  inputBytes: number,
): Promise<string> {
  if (operation === "compress")
    return describeShrinking(name, inputBytes, bytes);
  const limits = pictureLimits[operation];
  if (limits === undefined) return `Created ${name}.`;
  const report = await blobs.readJson(`${path}.json`);
  const parsed = reportSchema.safeParse(report.ok ? report.value : null);
  return parsed.success
    ? describeBook(name, parsed.data, limits)
    : `Created ${name}.`;
}

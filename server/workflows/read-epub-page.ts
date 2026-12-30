import { z } from "zod";
import type { Result } from "../../shared/result.ts";
import type { Blobs, Draft } from "./ports.ts";

const reportSchema = z.object({ problem: z.literal("protected").optional() });
const message =
  "This EPUB is copy-protected, so its text cannot be read. Only books without protection can be converted.";

/** Reads the page made from an EPUB, or says why there is none. */
export async function readEpubPage(
  blobs: Blobs,
  path: string,
): Promise<Result<Draft>> {
  const report = await blobs.readJson(`${path}.json`);
  if (!report.ok) return report;
  if (reportSchema.parse(report.value).problem === undefined)
    return blobs.readDraft(path);
  return { ok: false, failure: { code: "conversion-failed", message } };
}

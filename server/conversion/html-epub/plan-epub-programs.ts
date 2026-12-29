import type { JobRequest } from "../../../shared/job-request-schema.ts";
import type { ProgramPlan } from "../pdf/plan-pdf-program.ts";

type Request = Extract<JobRequest, { operation: "make-epub" }>;

// Pandoc's sandbox cannot write EPUB with Ubuntu's package, so the preparing
// program removes every address that pandoc would read from.
const pandocArgs = [
  // bug: epub-many-formulas
  "+RTS",
  "-M2G",
  "-RTS",
  "--quiet",
  "--from=html",
  "--to=epub3",
  "--mathml",
  "--epub-title-page=false",
] as const;

function listPandocArgs(outputPath: string, cover?: string): readonly string[] {
  return [
    ...pandocArgs,
    ...(cover === undefined ? [] : [`--epub-cover-image=${cover}`]),
    `--defaults=${outputPath}.yaml`,
    `--output=${outputPath}`,
    `${outputPath}.html`,
  ];
}

/** Plans the cleaning of a page and the writing of an EPUB from it. */
export function planEpubPrograms(
  { title, author, language }: Request,
  fileName: string,
  [page = "", cover]: readonly string[],
  outputPath: string,
): readonly ProgramPlan[] {
  const details = JSON.stringify({ title, author, language });
  const args = [page, outputPath, fileName, details];
  const pandoc = listPandocArgs(outputPath, cover);
  return [
    { program: "prepare-html", args, successCodes: [0] },
    { program: "pandoc", args: pandoc, successCodes: [0] },
  ];
}

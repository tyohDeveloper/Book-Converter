import type { JobRequest } from "../../../shared/job-request-schema.ts";
import type { ProgramPlan } from "../pdf/plan-pdf-program.ts";

type Request = Extract<JobRequest, { operation: "html-to-epub" }>;

// Pandoc's sandbox cannot write EPUB with Ubuntu's package, so the preparing
// program removes every address that pandoc would read from.
const pandocArgs = [
  "+RTS",
  "-M2G",
  "-RTS",
  "--quiet",
  "--from=html",
  "--to=epub3",
  "--mathml",
  "--epub-title-page=false",
] as const;

/** Plans the cleaning of a page and the writing of an EPUB from it. */
export function planEpubPrograms(
  { title, author, language }: Request,
  fileName: string,
  inputPaths: readonly string[],
  outputPath: string,
): readonly ProgramPlan[] {
  const details = JSON.stringify({ title, author, language });
  const files = [
    `--defaults=${outputPath}.yaml`,
    `--output=${outputPath}`,
    `${outputPath}.html`,
  ];
  return [
    {
      program: "prepare-html",
      args: [...inputPaths, outputPath, fileName, details],
      successCodes: [0],
    },
    { program: "pandoc", args: [...pandocArgs, ...files], successCodes: [0] },
  ];
}

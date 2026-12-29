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

/** Plans the cleaning of pages and the writing of one EPUB from them. */
export function planEpubPrograms(
  { title, author, language, fileIds }: Request,
  names: readonly string[],
  inputPaths: readonly string[],
  outputPath: string,
): readonly ProgramPlan[] {
  const details = JSON.stringify({ title, author, language });
  const pages = inputPaths.slice(0, fileIds.length);
  const files = pages.flatMap((path, index) => [path, names[index] ?? ""]);
  // The cover, if there is one, is the last input.
  const pandoc = listPandocArgs(outputPath, inputPaths[fileIds.length]);
  const args = [outputPath, details, ...files];
  return [
    { program: "prepare-html", args, successCodes: [0] },
    { program: "pandoc", args: pandoc, successCodes: [0] },
  ];
}

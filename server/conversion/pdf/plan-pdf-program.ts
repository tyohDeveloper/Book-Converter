import type { JobRequest } from "../../../shared/job-request-schema.ts";

export type ProgramPlan = Readonly<{
  program: "qpdf" | "gs";
  args: readonly string[];
  /** Exit codes that still mean a usable output file. */
  successCodes: readonly number[];
}>;

const compressionArgs = [
  "-sDEVICE=pdfwrite",
  "-dSAFER",
  "-dPDFSETTINGS=/ebook",
  "-dNOPAUSE",
  "-dQUIET",
  "-dBATCH",
  "-dSubsetFonts=true",
  "-dEmbedAllFonts=true",
  "-dDetectDuplicateImages=true",
] as const;

/** Chooses the program and arguments for a job. */
export function planPdfProgram(
  operation: JobRequest["operation"],
  inputPaths: readonly string[],
  outputPath: string,
): ProgramPlan {
  if (operation === "combine") {
    // With an explicit range, qpdf says why it cannot open a file.
    const pages = inputPaths.flatMap((path) => [
      `--file=${path}`,
      "--range=1-z",
    ]);
    const args = ["--empty", "--pages", ...pages, "--", outputPath];
    // qpdf exits with 3 when it repaired something and still wrote the file.
    return { program: "qpdf", args, successCodes: [0, 3] };
  }
  const args = [
    ...compressionArgs,
    `-sOutputFile=${outputPath}`,
    ...inputPaths,
  ];
  return { program: "gs", args, successCodes: [0] };
}

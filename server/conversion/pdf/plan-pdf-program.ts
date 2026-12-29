import type { JobRequest } from "../../../shared/job-request-schema.ts";

export type ProgramPlan = Readonly<{
  program: "qpdf" | "gs" | "read-pdf" | "prepare-docx" | "pandoc";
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

// With an explicit range, qpdf says why it cannot open a file.
const toRange = (path: string) => [`--file=${path}`, "--range=1-z"];

/** Chooses the program and arguments for a job that reads PDFs. */
export function planPdfProgram(
  operation: Exclude<JobRequest["operation"], "docx-to-html">,
  inputPaths: readonly string[],
  outputPath: string,
): ProgramPlan {
  switch (operation) {
    case "combine": {
      const pages = inputPaths.flatMap(toRange);
      const args = ["--empty", "--pages", ...pages, "--", outputPath];
      // qpdf exits with 3 when it repaired something and still wrote the file.
      return { program: "qpdf", args, successCodes: [0, 3] };
    }
    case "compress": {
      const output = `-sOutputFile=${outputPath}`;
      const args = [...compressionArgs, output, ...inputPaths];
      return { program: "gs", args, successCodes: [0] };
    }
    case "pdf-to-html": {
      const args = [...inputPaths, outputPath];
      return { program: "read-pdf", args, successCodes: [0] };
    }
  }
}

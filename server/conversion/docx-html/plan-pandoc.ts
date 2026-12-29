import type { ProgramPlan } from "../pdf/plan-pdf-program.ts";

// The sandbox stops pandoc from reading any file but its input. The first
// three arguments limit its memory, so a small file cannot unpack without end.
const pandocArgs = [
  "+RTS",
  "-M2G",
  "-RTS",
  "--sandbox",
  "--quiet",
  "--from=docx",
  "--to=html5",
  "--mathml",
  "--embed-resources",
  "--wrap=none",
] as const;

/** Plans the reading of one Word file into HTML content. */
export function planPandoc(
  inputPaths: readonly string[],
  outputPath: string,
): ProgramPlan {
  const args = [...pandocArgs, `--output=${outputPath}`, ...inputPaths];
  return { program: "pandoc", args, successCodes: [0] };
}

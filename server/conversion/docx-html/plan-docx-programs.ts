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

/** Plans the preparing of one Word file and its reading into HTML content. */
export function planDocxPrograms(
  inputPaths: readonly string[],
  outputPath: string,
): readonly ProgramPlan[] {
  const prepared = `${outputPath}.docx`;
  const args = [...pandocArgs, `--output=${outputPath}`, prepared];
  return [
    {
      program: "prepare-docx",
      args: [...inputPaths, prepared],
      successCodes: [0],
    },
    { program: "pandoc", args, successCodes: [0] },
  ];
}

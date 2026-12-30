import { join } from "node:path";
import { execPath } from "node:process";
import type { ProgramPlan } from "../conversion/pdf/plan-pdf-program.ts";

type Command = Readonly<{ path: string; args: readonly string[] }>;

const root = join(import.meta.dirname, "../..");
const ownPrograms: readonly string[] = [
  "read-pdf",
  "prepare-docx",
  "prepare-html",
  "prepare-epub",
];
const readable = ["server", "node_modules", "package.json"];

/**
 * Turns a plan into a command. This project's own programs run in Node with its
 * permissions cut to their code and the work directory: no network, no other files.
 */
export function findProgram(plan: ProgramPlan, workDirectory: string): Command {
  if (plan.args.includes("--from=docx")) {
    const template = `--template=${join(root, "data/docx-content.template")}`;
    return { path: "pandoc", args: [...plan.args, template] };
  }
  if (!ownPrograms.includes(plan.program))
    return { path: plan.program, args: plan.args };
  const args = [
    "--permission",
    ...readable.map((path) => `--allow-fs-read=${join(root, path)}`),
    `--allow-fs-read=${workDirectory}`,
    `--allow-fs-write=${workDirectory}`,
    join(root, `server/${plan.program}.ts`),
    ...plan.args,
  ];
  return { path: execPath, args };
}

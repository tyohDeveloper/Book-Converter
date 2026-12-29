import { join } from "node:path";
import { execPath } from "node:process";
import type { ProgramPlan } from "../conversion/pdf/plan-pdf-program.ts";

type Command = Readonly<{ path: string; args: readonly string[] }>;

const root = join(import.meta.dirname, "../..");
const readable = ["server", "node_modules", "package.json"];

/**
 * Turns a plan into a command. The PDF reader is Node with its permissions
 * cut to its own code and the work directory: no network, no other files.
 */
export function findProgram(plan: ProgramPlan, workDirectory: string): Command {
  if (plan.program === "pandoc") {
    const template = `--template=${join(root, "data/docx-content.template")}`;
    return { path: "pandoc", args: [...plan.args, template] };
  }
  if (plan.program !== "read-pdf") {
    return { path: plan.program, args: plan.args };
  }
  const args = [
    "--permission",
    ...readable.map((path) => `--allow-fs-read=${join(root, path)}`),
    `--allow-fs-read=${workDirectory}`,
    `--allow-fs-write=${workDirectory}`,
    join(root, "server/read-pdf.ts"),
    ...plan.args,
  ];
  return { path: execPath, args };
}

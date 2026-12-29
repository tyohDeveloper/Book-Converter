import { kill } from "node:process";
import type { Result } from "../../shared/result.ts";
import type { ProgramPlan } from "../conversion/pdf/plan-pdf-program.ts";
import type { Programs } from "../workflows/ports.ts";
import { findProgram } from "./find-program.ts";
import { startProgram } from "./start-program.ts";
import { waitForExit, type Exit } from "./wait-for-exit.ts";

const damagedPdf =
  "The PDF could not be processed. It may be damaged or password-protected.";
const damagedDocx =
  "The Word file could not be processed. It may be damaged or password-protected. Saving it again in Word as a Word Document (.docx) may help.";
const damagedEpub = "The EPUB could not be processed. It may be damaged.";
const damagedHtml = "The HTML file could not be turned into an EPUB.";

const isStopped = (signal: AbortSignal): boolean => signal.aborted;

function describeStop(signal: AbortSignal): Result<null> {
  const isTimeout =
    signal.reason instanceof Error && signal.reason.name === "TimeoutError";
  const failure = isTimeout
    ? ({ code: "conversion-failed", message: "It took too long." } as const)
    : ({ code: "cancelled", message: "Conversion cancelled." } as const);
  return { ok: false, failure };
}

function describeDamage({ program, args }: ProgramPlan): string {
  if (program === "prepare-html" || args.includes("--from=html"))
    return damagedHtml;
  if (program === "prepare-epub") return damagedEpub;
  const isDocx = program === "pandoc" || program === "prepare-docx";
  return isDocx ? damagedDocx : damagedPdf;
}

function describeFailure(plan: ProgramPlan, exit: Exit): Result<null> {
  const { program } = plan;
  console.error(`${program}:`, exit.details);
  const missing = `${program} is not installed on the server.`;
  // bug: shrink-misleading-error
  const message = exit.hasStarted ? describeDamage(plan) : missing;
  return { ok: false, failure: { code: "conversion-failed", message } };
}

function stopGroup(pid: number | undefined): void {
  try {
    if (pid !== undefined) kill(-pid, "SIGKILL");
  } catch {
    // The group has already exited.
  }
}

export function createProgramRunner(): Programs {
  return {
    run: async (plan, workDirectory, signal) => {
      if (isStopped(signal)) return describeStop(signal);
      const { path, args } = findProgram(plan, workDirectory);
      const child = startProgram(path, args, workDirectory);
      const stop = () => {
        stopGroup(child.pid);
      };
      signal.addEventListener("abort", stop, { once: true });
      const exit = await waitForExit(child);
      signal.removeEventListener("abort", stop);
      if (isStopped(signal)) return describeStop(signal);
      const isDone =
        exit.code !== null && plan.successCodes.includes(exit.code);
      return isDone ? { ok: true, value: null } : describeFailure(plan, exit);
    },
  };
}

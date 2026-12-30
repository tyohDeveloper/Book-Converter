import type { Result } from "../../shared/result.ts";

/** The outcome of a job from those of its parts. One part speaks for itself. */
export function sumUpParts(
  outcomes: readonly Result<string>[],
  total: number,
): Result<string> {
  const [only] = outcomes;
  if (total === 1 && only) return only;
  const made = outcomes.filter(({ ok }) => ok).length;
  const count = `${String(made)} of ${String(total)} files converted.`;
  if (outcomes.length < total) {
    const message = `Cancelled. ${count}`;
    return { ok: false, failure: { code: "cancelled", message } };
  }
  if (made > 0) return { ok: true, value: count };
  return { ok: false, failure: { code: "conversion-failed", message: count } };
}

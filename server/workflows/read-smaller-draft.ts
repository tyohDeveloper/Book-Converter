import type { Result } from "../../shared/result.ts";
import { isWorthRedrawing } from "../conversion/pdf/is-worth-redrawing.ts";
import { nameRepacked } from "../conversion/pdf/name-repacked.ts";
import type { Blobs, Draft } from "./ports.ts";

/** Picks between the two shrunken copies of a PDF. */
export async function readSmallerDraft(
  blobs: Blobs,
  redrawnPath: string,
): Promise<Result<Draft>> {
  const repacked = await blobs.readDraft(nameRepacked(redrawnPath));
  const redrawn = await blobs.readDraft(redrawnPath);
  if (!repacked.ok || !redrawn.ok) return redrawn.ok ? repacked : redrawn;
  return isWorthRedrawing(redrawn.value.bytes, repacked.value.bytes)
    ? redrawn
    : repacked;
}

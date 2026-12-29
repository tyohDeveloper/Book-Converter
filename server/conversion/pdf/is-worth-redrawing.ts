/** Losing picture quality has to save a tenth more than repacking does. */
export function isWorthRedrawing(
  redrawnBytes: number,
  repackedBytes: number,
): boolean {
  return redrawnBytes <= repackedBytes * 0.9;
}

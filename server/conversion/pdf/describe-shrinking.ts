/** Says how much smaller a PDF became, rounded down, so it never overstates. */
export function describeShrinking(
  name: string,
  inputBytes: number,
  outputBytes: number,
): string {
  const percent = Math.floor((1 - outputBytes / inputBytes) * 100);
  const saving = percent < 1 ? "less than 1%" : `${String(percent)}%`;
  return `Created ${name}, ${saving} smaller.`;
}

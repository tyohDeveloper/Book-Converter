/** Adds or removes an identifier, keeping the order files were chosen in. */
export function toggleId(
  ids: readonly string[],
  id: string,
  isIncluded: boolean,
): readonly string[] {
  const others = ids.filter((candidate) => candidate !== id);
  return isIncluded ? [...others, id] : others;
}

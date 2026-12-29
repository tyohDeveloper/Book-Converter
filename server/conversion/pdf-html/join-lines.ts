type Piece = Readonly<{ offset: number; text: string }>;

/** Decides what a line break becomes, given the text on both sides. */
function mendBreak(
  before: string,
  after: string,
  compounds: ReadonlySet<string>,
): Readonly<{ dropsHyphen: boolean; space: string }> {
  if (!before.endsWith("-")) return { dropsHyphen: false, space: " " };
  const start = /[\p{L}-]+-$/u.exec(before)?.[0] ?? "";
  const end = /^\p{L}+/u.exec(after)?.[0] ?? "";
  const isDivided = /\p{Ll}-$/u.test(start) && /^\p{Ll}/u.test(end);
  // "out-of-the-" is already a compound; "good-" is one if printed so elsewhere.
  const isCompound =
    start.slice(0, -1).includes("-") ||
    compounds.has((start + end).toLowerCase());
  return { dropsHyphen: isDivided && !isCompound, space: "" };
}

/**
 * Joins printed lines into running text. Each piece keeps its offset in the
 * original text, so that styles can still be found.
 */
export function joinLines(
  text: string,
  compounds: ReadonlySet<string>,
): readonly Piece[] {
  const lines = text.split("\n");
  let offset = 0;
  return lines.flatMap((line, index) => {
    const start = offset;
    offset += line.length + 1;
    const next = lines[index + 1];
    if (next === undefined) return [{ offset: start, text: line }];
    const { dropsHyphen, space } = mendBreak(line, next, compounds);
    const kept = dropsHyphen ? line.slice(0, -1) : line;
    const end = { offset: start + line.length, text: space };
    return [{ offset: start, text: kept }, end];
  });
}

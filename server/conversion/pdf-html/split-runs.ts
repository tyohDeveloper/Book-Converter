/** A number or two can be missing where the reader overlooked one. */
const largestGap = 3;
const shortestRun = 3;

/** Splits numbered items into runs that each count up from 1. */
export function splitRuns<T extends Readonly<{ id: string }>>(
  items: readonly T[],
): readonly (readonly T[])[] {
  const runs: T[][] = [];
  let last = 0;
  for (const item of items) {
    const number = /^\d+$/.test(item.id) ? Number(item.id) : 0;
    if (number === 1) {
      runs.push([item]);
      last = 1;
    } else if (number > last && number <= last + largestGap) {
      runs.at(-1)?.push(item);
      last = number;
    }
  }
  return runs.filter(({ length }) => length >= shortestRun);
}

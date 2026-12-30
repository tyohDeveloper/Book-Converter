import type { Marker } from "./find-markers.ts";
import type { Note } from "./find-notes.ts";
import { splitRuns } from "./split-runs.ts";

export type Match = Readonly<{ marker: Marker; note: Note }>;
type Run<T> = readonly T[];

const lastNumber = (run: Run<{ id: string }>) => Number(run.at(-1)?.id ?? 0);

/** A footnote and the only marker on its page with the same sign. */
function matchOnPage(
  markers: readonly Marker[],
  notes: readonly Note[],
): readonly Match[] {
  return notes.flatMap((note) => {
    const isSame = ({ page, id }: Marker | Note) =>
      page === note.page && id === note.id;
    const [marker, ...others] = markers.filter(isSame);
    const isOnly = others.length === 0 && notes.filter(isSame).length === 1;
    return marker && isOnly ? [{ marker, note }] : [];
  });
}

const matchRun = (markers: Run<Marker>, notes: Run<Note>) =>
  notes.flatMap((note) => {
    const marker = markers.find(({ id }) => id === note.id);
    return marker ? [{ marker, note }] : [];
  });

/** Runs whose ends differ by more than this share are not a pair. */
const largestDifference = 0.2;

/** The marker run that ends closest to where a note run ends. */
function findClosest(runs: readonly Run<Marker>[], end: number): number {
  const differences = runs.map((run) => Math.abs(lastNumber(run) - end));
  const least = Math.min(...differences);
  return least <= end * largestDifference ? differences.indexOf(least) : -1;
}

/**
 * Endnotes: each chapter's notes and markers count up from 1, and the chapters
 * pair in order. Only as many marker runs are passed over as there are chapters
 * whose notes the reader lost.
 */
function matchRuns(
  markers: readonly Marker[],
  notes: readonly Note[],
): readonly Match[] {
  const noteRuns = splitRuns(notes);
  let rest = splitRuns(markers);
  let lost = Math.max(0, rest.length - noteRuns.length);
  return noteRuns.flatMap((run) => {
    const at = findClosest(rest.slice(0, lost + 1), lastNumber(run));
    const pair = rest[at];
    if (!pair) return [];
    rest = rest.slice(at + 1);
    lost -= at;
    return matchRun(pair, run);
  });
}

/** Matches notes to their markers, and leaves out any that are uncertain. */
export function matchNotes(
  markers: readonly Marker[],
  notes: readonly Note[],
): readonly Match[] {
  const onPage = matchOnPage(markers, notes);
  const otherMarkers = markers.filter(
    (marker) => !onPage.some((match) => match.marker === marker),
  );
  const otherNotes = notes.filter(
    (note) => !onPage.some((match) => match.note === note),
  );
  return [...onPage, ...matchRuns(otherMarkers, otherNotes)];
}

import type { FileView } from "../../../shared/session-view-schema.ts";
import { groupFiles } from "./group-files.ts";

type Props = Readonly<{
  files: readonly FileView[];
  hasSelection: boolean;
  onSelect: (ids: readonly string[]) => void;
}>;

/** Selects all files of one kind, because a book can have hundreds. */
export function SelectMany({ files, hasSelection, onSelect }: Props) {
  const groups = groupFiles(files.filter(({ kind }) => kind !== "css"));
  if (groups.length === 0) return null;
  return (
    <div className="row">
      {groups.map(({ label, ids }) => (
        <button
          key={label}
          type="button"
          data-testid={`button-files-all-${label.toLowerCase()}`}
          onClick={() => {
            onSelect(ids);
          }}
        >
          Select all {label} files ({ids.length})
        </button>
      ))}
      <button
        type="button"
        disabled={!hasSelection}
        data-testid="button-files-none"
        onClick={() => {
          onSelect([]);
        }}
      >
        Select none
      </button>
    </div>
  );
}

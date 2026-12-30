import type { FileView } from "../../../shared/session-view-schema.ts";
import type { Changes } from "../session/use-changes.ts";
import { groupFiles } from "./group-files.ts";

type Props = Readonly<{
  files: readonly FileView[];
  selected: readonly FileView[];
  changes: Changes;
  onSelect: (ids: readonly string[]) => void;
}>;

/** Selects all files of one kind, because a book can have hundreds. */
export function SelectMany(props: Props) {
  const { files, selected, changes, onSelect } = props;
  const groups = groupFiles(files.filter(({ kind }) => kind !== "css"));
  if (groups.length === 0) return null;
  return (
    <div className="row file-actions">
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
        disabled={selected.length === 0}
        data-testid="button-files-none"
        onClick={() => {
          onSelect([]);
        }}
      >
        Select none
      </button>
      <button
        type="button"
        disabled={selected.length === 0}
        data-testid="button-files-download-selected"
        onClick={() => void changes.downloadAll(selected)}
      >
        Download selected as a ZIP
      </button>
    </div>
  );
}

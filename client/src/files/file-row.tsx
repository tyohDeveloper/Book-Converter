import type { FileView } from "../../../shared/session-view-schema.ts";
import type { Changes } from "../session/use-changes.ts";
import { formatBytes } from "./format-bytes.ts";

type Props = Readonly<{
  file: FileView;
  changes: Changes;
  isBusy: boolean;
  isSelected: boolean;
  onSelect: (isSelected: boolean) => void;
}>;

export function FileRow(props: Props) {
  const { file, changes, isBusy, isSelected, onSelect } = props;
  return (
    <li className="row" data-testid={`panel-files-row-${file.id}`}>
      <label className="row file-name">
        <input
          type="checkbox"
          checked={isSelected}
          disabled={file.kind !== "pdf" && file.kind !== "docx"}
          data-testid={`checkbox-files-select-${file.id}`}
          onChange={(event) => {
            onSelect(event.target.checked);
          }}
        />
        <span>
          {file.name}{" "}
          <span className="muted">
            {formatBytes(file.bytes)}
            {file.origin === "output" ? ", converted" : ""}
          </span>
        </span>
      </label>
      <button
        type="button"
        aria-label={`Download ${file.name}`}
        data-testid={`button-files-download-${file.id}`}
        onClick={() => void changes.download(file)}
      >
        Download
      </button>
      <button
        type="button"
        disabled={isBusy}
        aria-label={`Remove ${file.name}`}
        data-testid={`button-files-remove-${file.id}`}
        onClick={() => void changes.deleteFile(file)}
      >
        Remove
      </button>
    </li>
  );
}

import limits from "../../../data/limits.json" with { type: "json" };
import type { FileView } from "../../../shared/session-view-schema.ts";
import { formatBytes } from "../files/format-bytes.ts";
import type { Changes } from "../session/use-changes.ts";

type Props = Readonly<{
  selected: readonly FileView[];
  changes: Changes;
  isBusy: boolean;
}>;

export function ShrinkTool({ selected, changes, isBusy }: Props) {
  const only = selected.length === 1 ? selected[0] : undefined;
  return (
    <section aria-labelledby="shrink-title">
      <h2 id="shrink-title">Shrink a PDF</h2>
      <p className="muted" data-testid="text-shrink-hint">
        Choose a PDF here to add only the smaller copy to your files, or select
        one above. Pictures may lose detail, and form fields may become plain
        text.
      </p>
      <label>
        <span>PDF to shrink, up to {formatBytes(limits.maxShrinkBytes)}</span>
        <br />
        <input
          type="file"
          accept=".pdf"
          disabled={isBusy}
          data-testid="input-shrink-file"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void changes.shrink(file);
            event.target.value = "";
          }}
        />
      </label>
      <p>
        <button
          type="button"
          className="primary"
          disabled={isBusy || !only}
          data-testid="button-shrink-selected"
          onClick={() => {
            if (only)
              void changes.startJob({ operation: "compress", fileId: only.id });
          }}
        >
          Shrink selected PDF
        </button>
      </p>
    </section>
  );
}

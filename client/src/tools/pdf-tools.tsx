import { useState } from "react";
import type { FileView } from "../../../shared/session-view-schema.ts";
import type { Changes } from "../session/use-changes.ts";

type Props = Readonly<{
  selected: readonly FileView[];
  changes: Changes;
  isBusy: boolean;
}>;

export function PdfTools({ selected, changes, isBusy }: Props) {
  const [name, setName] = useState("Combined");
  const only = selected.length === 1 ? selected[0] : undefined;
  const fileIds = selected.map(({ id }) => id);
  const canCombine = !isBusy && selected.length > 1 && name.trim() !== "";
  const startOnly = (operation: "compress" | "pdf-to-html") => {
    if (only) void changes.startJob({ operation, fileId: only.id });
  };
  return (
    <section aria-labelledby="tools-title">
      <h2 id="tools-title">PDF tools</h2>
      <p className="muted" data-testid="text-tools-hint">
        Select PDFs above. They are combined in the order you select them.
        Compressing and converting take one PDF at a time. HTML has the text
        only: pictures are not converted yet.
      </p>
      {selected.length > 1 && (
        <ol data-testid="display-tools-order">
          {selected.map((file) => (
            <li key={file.id}>{file.name}</li>
          ))}
        </ol>
      )}
      <div className="row">
        <label className="row">
          Name
          <input
            type="text"
            value={name}
            maxLength={200}
            data-testid="input-tools-name"
            onChange={(event) => {
              setName(event.target.value);
            }}
          />
        </label>
        <button
          type="button"
          className="primary"
          disabled={!canCombine}
          data-testid="button-tools-combine"
          onClick={() =>
            void changes.startJob({ operation: "combine", fileIds, name })
          }
        >
          Combine
        </button>
        <button
          type="button"
          className="primary"
          disabled={isBusy || !only}
          data-testid="button-tools-compress"
          onClick={() => {
            startOnly("compress");
          }}
        >
          Compress
        </button>
        <button
          type="button"
          className="primary"
          disabled={isBusy || !only}
          data-testid="button-tools-html"
          onClick={() => {
            startOnly("pdf-to-html");
          }}
        >
          Convert to HTML
        </button>
      </div>
    </section>
  );
}

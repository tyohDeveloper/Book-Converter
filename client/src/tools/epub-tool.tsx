import { useState } from "react";
import type { FileView } from "../../../shared/session-view-schema.ts";
import type { Changes } from "../session/use-changes.ts";

type Props = Readonly<{
  selected: readonly FileView[];
  changes: Changes;
  isBusy: boolean;
}>;

const fields = [
  { name: "title", label: "Title", maxLength: 500 },
  { name: "author", label: "Author", maxLength: 500 },
  { name: "language", label: "Language code", maxLength: 35 },
] as const;
const empty = { title: "", author: "", language: "" };

export function EpubTool({ selected, changes, isBusy }: Props) {
  const [details, setDetails] = useState(empty);
  const only = selected.length === 1 ? selected[0] : undefined;
  return (
    <section aria-labelledby="epub-title">
      <h2 id="epub-title">Make an EPUB</h2>
      <p className="muted" id="epub-hint" data-testid="text-epub-hint">
        Select one Word, PDF or HTML file above. To check or correct the text
        first, convert it to HTML and select that. A blank title or language
        comes from the file. The language is en, for English, if the file does
        not say.
      </p>
      <div className="row">
        {fields.map(({ name, label, maxLength }) => (
          <label key={name} className="row">
            {label}
            <input
              type="text"
              value={details[name]}
              maxLength={maxLength}
              aria-describedby="epub-hint"
              data-testid={`input-epub-${name}`}
              onChange={(event) => {
                setDetails({ ...details, [name]: event.target.value });
              }}
            />
          </label>
        ))}
      </div>
      <p>
        <button
          type="button"
          className="primary"
          disabled={isBusy || !only}
          data-testid="button-epub-make"
          onClick={() => {
            if (only)
              void changes.startJob({
                operation: "make-epub",
                fileId: only.id,
                ...details,
              });
          }}
        >
          Make EPUB
        </button>
      </p>
    </section>
  );
}

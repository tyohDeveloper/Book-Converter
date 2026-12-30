import { useState } from "react";
import type { FileView } from "../../../shared/session-view-schema.ts";
import type { Changes } from "../session/use-changes.ts";

type Props = Readonly<{
  selected: readonly FileView[];
  pictures: readonly FileView[];
  changes: Changes;
  isBusy: boolean;
}>;

const fields = [
  { name: "title", label: "Title", maxLength: 500 },
  { name: "author", label: "Author", maxLength: 500 },
  { name: "language", label: "Language code", maxLength: 35 },
] as const;
const empty = { title: "", author: "", language: "" };

export function EpubTool({ selected, pictures, changes, isBusy }: Props) {
  const [details, setDetails] = useState(empty);
  const only = selected.length === 1 ? selected[0] : undefined;
  const [cover = null] = pictures;
  const canMake = !isBusy && only !== undefined && pictures.length < 2;
  return (
    <section aria-labelledby="epub-title">
      <h2 id="epub-title">Make an EPUB from HTML</h2>
      <p className="muted" id="epub-hint" data-testid="text-epub-hint">
        Select one HTML file above, and a JPEG or PNG picture too if you want a
        cover. Convert other files to HTML first. Anything left blank comes from
        the HTML file; the language is en, for English, if it does not say.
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
          disabled={!canMake}
          data-testid="button-epub-make"
          onClick={() => {
            if (only)
              void changes.startJob({
                operation: "make-epub",
                fileId: only.id,
                coverId: cover?.id ?? null,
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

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
  const [cover = null] = pictures;
  const canMake = !isBusy && selected.length > 0 && pictures.length < 2;
  return (
    <section aria-labelledby="epub-title">
      <h2 id="epub-title">Make an EPUB from HTML</h2>
      <p className="muted" id="epub-hint" data-testid="text-epub-hint">
        Select one or more HTML files above; they become one book, in the order
        you select them. Select a JPEG or PNG picture too if you want a cover.
        Anything left blank comes from the first HTML file. The language is en,
        for English, if that file does not say.
      </p>
      {selected.length > 1 && (
        <ol data-testid="display-epub-order">
          {selected.map((file) => (
            <li key={file.id}>{file.name}</li>
          ))}
        </ol>
      )}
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
            void changes.startJob({
              operation: "make-epub",
              fileIds: selected.map(({ id }) => id),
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

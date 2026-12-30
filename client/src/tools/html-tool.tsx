import type { FileView } from "../../../shared/session-view-schema.ts";
import type { Changes } from "../session/use-changes.ts";

type Props = Readonly<{
  selected: readonly FileView[];
  changes: Changes;
  isBusy: boolean;
}>;

function chooseOperation(kind: FileView["kind"]) {
  if (kind === "pdf") return "pdf-to-html";
  return kind === "docx" ? "docx-to-html" : "epub-to-html";
}

export function HtmlTool({ selected, changes, isBusy }: Props) {
  return (
    <section aria-labelledby="html-title">
      <h2 id="html-title">Convert to HTML</h2>
      <p className="muted" data-testid="text-html-hint">
        Select PDFs, Word files (.docx) or EPUBs above. Each becomes one HTML
        file, which is added to your files. A book&apos;s own styles are not
        kept.
      </p>
      <button
        type="button"
        className="primary"
        disabled={isBusy || selected.length === 0}
        data-testid="button-html-convert"
        onClick={() => {
          void changes.startJob(
            selected.map(({ id, kind }) => ({
              operation: chooseOperation(kind),
              fileId: id,
            })),
          );
        }}
      >
        Convert to HTML
      </button>
    </section>
  );
}

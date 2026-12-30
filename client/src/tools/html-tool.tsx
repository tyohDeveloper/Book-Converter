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
  const only = selected.length === 1 ? selected[0] : undefined;
  return (
    <section aria-labelledby="html-title">
      <h2 id="html-title">Convert to HTML</h2>
      <p className="muted" data-testid="text-html-hint">
        Select one PDF, Word file (.docx) or EPUB above. The HTML file is added
        to your files, to download or to use in the next step. Fonts and layout
        styles of an EPUB are not kept.
      </p>
      <button
        type="button"
        className="primary"
        disabled={isBusy || !only}
        data-testid="button-html-convert"
        onClick={() => {
          if (only)
            void changes.startJob({
              operation: chooseOperation(only.kind),
              fileId: only.id,
            });
        }}
      >
        Convert to HTML
      </button>
    </section>
  );
}

import type { FileView } from "../../../shared/session-view-schema.ts";
import type { Changes } from "../session/use-changes.ts";

type Props = Readonly<{
  selected: readonly FileView[];
  changes: Changes;
  isBusy: boolean;
}>;

export function EpubReader({ selected, changes, isBusy }: Props) {
  const only = selected.length === 1 ? selected[0] : undefined;
  return (
    <section aria-labelledby="epub-reader-title">
      <h2 id="epub-reader-title">Read an EPUB</h2>
      <p className="muted" data-testid="text-epub-reader-hint">
        Select one EPUB above. Its text and pictures go into one HTML file; its
        own styles are not kept.
      </p>
      <button
        type="button"
        className="primary"
        disabled={isBusy || !only}
        data-testid="button-epub-html"
        onClick={() => {
          if (only)
            void changes.startJob({
              operation: "epub-to-html",
              fileId: only.id,
            });
        }}
      >
        Convert EPUB to HTML
      </button>
    </section>
  );
}

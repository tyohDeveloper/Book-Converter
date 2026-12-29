import type { FileView } from "../../../shared/session-view-schema.ts";
import type { Changes } from "../session/use-changes.ts";

type Props = Readonly<{
  selected: readonly FileView[];
  changes: Changes;
  isBusy: boolean;
}>;

export function WordTools({ selected, changes, isBusy }: Props) {
  const only = selected.length === 1 ? selected[0] : undefined;
  return (
    <section aria-labelledby="word-title">
      <h2 id="word-title">Word tools</h2>
      <p className="muted" data-testid="text-word-hint">
        Select one Word file (.docx) above. Text inside text boxes and some
        fields is left out for now.
      </p>
      <button
        type="button"
        className="primary"
        disabled={isBusy || !only}
        data-testid="button-word-html"
        onClick={() => {
          if (only)
            void changes.startJob({
              operation: "docx-to-html",
              fileId: only.id,
            });
        }}
      >
        Convert Word to HTML
      </button>
    </section>
  );
}

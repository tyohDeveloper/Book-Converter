import limits from "../../../data/limits.json" with { type: "json" };
import type { Changes } from "../session/use-changes.ts";
import { formatBytes } from "./format-bytes.ts";

const accepted = ".pdf,.docx,.epub,.html,.htm,.xhtml,.css,.jpg,.jpeg,.png";

type Props = Readonly<{ changes: Changes; isBusy: boolean }>;

export function UploadPanel({ changes, isBusy }: Props) {
  return (
    <section aria-labelledby="upload-title">
      <h2 id="upload-title">Add files</h2>
      <label>
        <span>
          PDF, Word, EPUB, HTML, CSS, JPEG or PNG, up to{" "}
          {formatBytes(limits.maxFileBytes)} each
        </span>
        <br />
        <input
          type="file"
          multiple
          accept={accepted}
          disabled={isBusy}
          data-testid="input-files-upload"
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = "";
            void changes.upload(files);
          }}
        />
      </label>
    </section>
  );
}

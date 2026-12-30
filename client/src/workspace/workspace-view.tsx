import { useState } from "react";
import type { SessionView } from "../../../shared/session-view-schema.ts";
import type { Reply } from "../api/request-server.ts";
import { CleanUpButton } from "../cleanup/clean-up-button.tsx";
import { FileRow } from "../files/file-row.tsx";
import { SelectMany } from "../files/select-many.tsx";
import { toggleId } from "../files/toggle-id.ts";
import { UploadPanel } from "../files/upload-panel.tsx";
import { useChanges } from "../session/use-changes.ts";
import { EpubTool } from "../tools/epub-tool.tsx";
import { HtmlTool } from "../tools/html-tool.tsx";
import { JobStatus } from "../tools/job-status.tsx";
import { PdfTools } from "../tools/pdf-tools.tsx";
import { ShrinkTool } from "../tools/shrink-tool.tsx";

type Props = Readonly<{
  session: SessionView;
  show: (reply: Reply<SessionView>) => void;
}>;

export function WorkspaceView({ session, show }: Props) {
  const changes = useChanges(show);
  const [chosen, setChosen] = useState<readonly string[]>([]);
  const { files, job } = session;
  const selected = chosen.flatMap((id) => files.filter((f) => f.id === id));
  const pdfs = selected.filter(({ kind }) => kind === "pdf");
  const sources = selected.filter(({ kind }) =>
    /^(?:pdf|docx|epub)$/.test(kind),
  );
  const pages = selected.filter(({ kind }) => /html$/.test(kind));
  const pictures = selected.filter(({ kind }) => /^(?:jpeg|png)$/.test(kind));
  const isBusy = changes.busy !== "" || job?.status === "running";
  return (
    <>
      <UploadPanel changes={changes} isBusy={isBusy} />
      <section aria-labelledby="files-title">
        <div className="row">
          <h2 id="files-title" className="file-name">
            Files
          </h2>
          <CleanUpButton changes={changes} />
        </div>
        {files.length === 0 && (
          <p className="muted" data-testid="text-files-empty">
            No files yet.
          </p>
        )}
        <SelectMany
          files={files}
          selected={selected}
          changes={changes}
          onSelect={setChosen}
        />
        <ul className="file-list" data-testid="panel-files-list">
          {files.map((file) => (
            <FileRow
              key={file.id}
              file={file}
              changes={changes}
              isBusy={isBusy}
              isSelected={chosen.includes(file.id)}
              onSelect={(isSelected) => {
                setChosen(toggleId(chosen, file.id, isSelected));
              }}
            />
          ))}
        </ul>
      </section>
      <HtmlTool selected={sources} changes={changes} isBusy={isBusy} />
      <EpubTool
        selected={pages}
        pictures={pictures}
        changes={changes}
        isBusy={isBusy}
      />
      <PdfTools selected={pdfs} changes={changes} isBusy={isBusy} />
      <ShrinkTool selected={pdfs} changes={changes} isBusy={isBusy} />
      <JobStatus job={job} changes={changes} />
      {changes.error !== "" && (
        <p role="alert" className="error" data-testid="text-workspace-error">
          {changes.error}
        </p>
      )}
    </>
  );
}

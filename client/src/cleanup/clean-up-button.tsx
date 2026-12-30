import { useRef, useState } from "react";
import { storageUsageSchema } from "../../../shared/storage-usage-schema.ts";
import { requestServer } from "../api/request-server.ts";
import { formatBytes } from "../files/format-bytes.ts";
import type { Changes } from "../session/use-changes.ts";

type Props = Readonly<{ changes: Changes }>;

export function CleanUpButton({ changes }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [usage, setUsage] = useState("");
  const ask = async () => {
    const used = await requestServer("storage", storageUsageSchema);
    setUsage(used.ok ? ` This frees ${formatBytes(used.value.bytes)}.` : "");
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();
  return (
    <>
      <button
        type="button"
        className="danger"
        data-testid="button-cleanup-open"
        onClick={() => void ask()}
      >
        Clean up files
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="cleanup-title"
        data-testid="panel-cleanup-confirm"
      >
        <h2 id="cleanup-title">Clean up files?</h2>
        <p data-testid="text-cleanup-explanation">
          This stops any conversion and deletes every temporary file on the
          server, including uploads and results you have not downloaded.{usage}
        </p>
        <div className="row">
          <button
            type="button"
            data-testid="button-cleanup-cancel"
            onClick={close}
          >
            Keep files
          </button>
          <button
            type="button"
            className="danger"
            data-testid="button-cleanup-confirm"
            onClick={() => {
              close();
              void changes.cleanUp();
            }}
          >
            Delete all files
          </button>
        </div>
      </dialog>
    </>
  );
}

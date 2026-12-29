import { useState } from "react";
import type { SessionView } from "../../../shared/session-view-schema.ts";
import type { Reply } from "../api/request-server.ts";

/** Runs one change at a time, tracking its label and any failure. */
export function useChangeStatus(show: (reply: Reply<SessionView>) => void) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const change = async (
    label: string,
    sent: () => Promise<Reply<SessionView>>,
  ) => {
    setError("");
    setBusy(label);
    const reply = await sent();
    if (reply.ok || reply.failure.code === "session-ended") show(reply);
    if (!reply.ok) setError(reply.failure.message);
    setBusy("");
    return reply.ok;
  };
  return { error, busy, change, setError };
}

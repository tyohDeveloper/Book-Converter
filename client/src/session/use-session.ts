import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  sessionViewSchema,
  type SessionView,
} from "../../../shared/session-view-schema.ts";
import { sessionStartedSchema } from "../../../shared/session-started-schema.ts";
import { requestServer, type Reply } from "../api/request-server.ts";
import { sendJson } from "../api/send-json.ts";
import { sessionKey } from "./session-key.ts";

const queryKey = ["session"];
const readSession = () => requestServer("session", sessionViewSchema);

async function startSession(takeOver: boolean): Promise<Reply<SessionView>> {
  const started = await sendJson("POST", "session", sessionStartedSchema, {
    takeOver,
  });
  if (!started.ok) return started;
  sessionKey.write(started.value.sessionId);
  return readSession();
}

/** Reopens this tab's session; a tab that never had one starts one. */
function openSession(): Promise<Reply<SessionView>> {
  return sessionKey.read() === "" ? startSession(false) : readSession();
}

/** The session as the server last reported it; polls while a job runs. */
export function useSession() {
  const client = useQueryClient();
  const { data: reply } = useQuery({
    queryKey,
    queryFn: openSession,
    refetchInterval: ({ state }) =>
      state.data?.ok && state.data.value.job?.status === "running"
        ? 1000
        : false,
  });
  const show = (next: Reply<SessionView>) => {
    client.setQueryData(queryKey, next);
  };
  const start = async (takeOver: boolean) => {
    show(await startSession(takeOver));
  };
  return { reply, show, start };
}

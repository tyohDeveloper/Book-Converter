import { SessionGate } from "./session/session-gate.tsx";
import { useSession } from "./session/use-session.ts";
import { WorkspaceView } from "./workspace/workspace-view.tsx";

export function App() {
  const { reply, show, start } = useSession();
  return (
    <main>
      <h1>Book Converter</h1>
      {!reply && <p role="status">Opening…</p>}
      {reply?.ok === true && (
        <WorkspaceView session={reply.value} show={show} />
      )}
      {reply?.ok === false && (
        <SessionGate
          code={reply.failure.code}
          message={reply.failure.message}
          onStart={(takeOver) => void start(takeOver)}
        />
      )}
    </main>
  );
}

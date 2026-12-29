type Props = Readonly<{
  code: string;
  message: string;
  onStart: (takeOver: boolean) => void;
}>;

/** Shown when this tab has no session: in use elsewhere, or ended. */
export function SessionGate({ code, message, onStart }: Props) {
  const isInUse = code === "in-use";
  return (
    <section role="alert" data-testid="panel-session-gate">
      <p>{message}</p>
      {isInUse && (
        <p>
          Taking over ends the other session. Its files stay on the server until
          you clean up.
        </p>
      )}
      <button
        type="button"
        className="primary"
        data-testid="button-session-start"
        onClick={() => {
          onStart(isInUse);
        }}
      >
        {isInUse ? "Take over" : "Start"}
      </button>
    </section>
  );
}

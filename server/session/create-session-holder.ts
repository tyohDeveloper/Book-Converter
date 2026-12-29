import type { SessionState } from "./session-state.ts";

export type SessionHolder = Readonly<{
  current: () => SessionState | null;
  replace: (next: SessionState) => void;
  update: (change: (state: SessionState) => SessionState) => void;
}>;

// EXCEPTION E-1 (profiles §2.2, C-27): the server holds the session and it has
// no idle limit, because one person uses the application and cleans up by hand.
// Owner David Hoyt; approved 2026-12-29; expires 2027-12-29; renew yearly while
// conversions need server programs. Details: docs/EXCEPTIONS.md.
/** Holds the one live session. Every change passes through here (C-8). */
export function createSessionHolder(): SessionHolder {
  let state: SessionState | null = null;
  return {
    current: () => state,
    replace: (next) => {
      state = next;
    },
    update: (change) => {
      if (state) state = change(state);
    },
  };
}

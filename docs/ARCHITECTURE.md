# Architecture

A React page and one Node process. The server keeps one session in memory and its
files in a temporary directory. It converts by running outside programs.

## Roles

`eslint.config.js` enforces this table. A file outside it fails lint.

| Role             | Paths                                                                     |
| ---------------- | ------------------------------------------------------------------------- |
| VIEW             | `client/src/**/*.tsx`                                                     |
| CONTROLLER       | `client/src/api`, `client/src/session`, `server/http`, `server/workflows` |
| STATE            | `server/session`                                                          |
| PURE             | `server/conversion`, `shared`, `client/src/files/*.ts`                    |
| DATA             | `data`, `client/src/tokens.css`                                           |
| PLATFORM-AMBIENT | `server/platform`, `client/src/session/session-key.ts`                    |
| Entry points     | `server/main.ts`, `client/src/main.tsx`                                   |

There is no PURE-CORE, MODEL or REMOTE. Design tokens are the custom properties in
`client/src/tokens.css`.

## Flow

1. The page sends a request with the session identifier in a header, never in a URL.
2. `server/http` checks it against a schema in `shared` and calls a workflow.
3. The workflow asks `server/session` for the next state and uses the ports for effects.
4. The reply is the whole session. The page shows it and asks again each second while a job runs.

`server/workflows/ports.ts` declares the ports. Failures cross roles as `Result` values.

## State

| State                               | Class        | Place                                     |
| ----------------------------------- | ------------ | ----------------------------------------- |
| Session: files and current job      | session      | `server/session/create-session-holder.ts` |
| Session identifier                  | session      | `sessionStorage`                          |
| Selection, output name, open dialog | UI-transient | React components                          |

Nothing is durable, so there is no database and no migration.

## Files

Everything is under one private directory, `book-converter-files`, inside the
configured temporary directory:

- `<session>/files/<sha256>`: content, stored once however often it is uploaded.
- `<session>/work/<id>/`: one job's working directory, removed when the job ends.
  Input files appear in it as links ending in `.pdf`, the only PDF names that
  Ubuntu's security profile lets qpdf open.

The directory is emptied when the server starts, after it has taken its port, so a
second copy cannot delete a running copy's files. "Clean up files" cancels the job
and empties it. `data/limits.json` holds the size and time limits.

`sync-ports.json` lists the synchronous data ports.

## Outside programs

qpdf combines and Ghostscript compresses. Each runs as a separate process with a
fixed argument list, no shell, a minimal environment and a time limit. Ghostscript
runs in its safe mode. Neither is confined by the operating system yet; the
container work will add that.

## Personal data

None is collected. Uploaded files may contain it; they stay in the temporary
directory, and file names and contents are not logged by the application. Program
error output is logged and can include temporary paths.

## Portability

No component is planned to move to another language (PT-1). There are no compute
components (CK-1). All data and configuration files are JSON.

## Browsers

The current versions of the browsers in the standards. No feature is known to be
missing in any of them; only Chromium is tested automatically.

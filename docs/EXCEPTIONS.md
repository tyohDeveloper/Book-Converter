# Exceptions

`npm run check:exceptions` fails when an entry is past its expiry date.

| ID  | Rule (1.9.4.0)                | Scope                               | Reason                                                                                                                                                                                     | Owner      | Approved                | Renewal                                                      | Expires    |
| --- | ----------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ----------------------- | ------------------------------------------------------------ | ---------- |
| E-1 | profiles §2.2                 | `server/session`, `server/platform` | The server holds the session, not the browser, because conversions need server programs. There is no idle limit: the user deletes files with "Clean up files", and a restart deletes them. | David Hoyt | 2026-12-29              | Repeats: renew each year while conversions run on the server | 2027-12-29 |
| E-2 | profiles §3.1 (offline shell) | `client`                            | The page has a manifest but no offline shell, because nothing works without the server.                                                                                                    | David Hoyt | On merge of the rewrite | Repeats: renew each year while the network is required       | 2027-12-29 |

## Accessibility baseline

Empty. The automated check found no violations.

## Existing carve-outs

None. There are no inline lint suppressions.

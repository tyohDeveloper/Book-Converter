# Agent contract

Read before changing code: README.md, docs/ARCHITECTURE.md,
docs/CODING-STANDARDS.md, docs/EXCEPTIONS.md, docs/adr/, STANDARDS-ADOPTION.json.

- Get the rule text from the adopted tag; docs/CODING-STANDARDS.md says how.
- The delivery profile and ports are in STANDARDS-ADOPTION.json. Change them there first.
- Run `npm run verify` before each commit. Do not weaken a check to pass it.
- Do not add timers or background deletion of files (E-1).
- Do not add a database, a login or concurrent sessions without the owner's decision.
- Run outside programs only through the `Programs` port.
- When porting a conversion, follow docs/PORTING.md.
- Checkpoint substantial plans in GitHub. Keep commits and pull requests small and single-purpose.
- Track a bug that is found but not fixed as a GitHub issue. Where its place in the code is
  known, mark it `// bug: <name>`; the issue gives the name and file. Remove the marker with the bug.
- Record each fact once and refer to it by name.
- Reviews do not authorize changes. Propose rule changes in the standards hub, not here.

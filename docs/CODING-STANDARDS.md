# Coding standards

The source of truth is `tyohDeveloper/engineering-standards`, release 1.9.4.0, tag
`standards-1.9.4.0`, commit `4551ba0572b6352ade2990336cb868515ced10fd`. Load it with:

```sh
git clone --branch standards-1.9.4.0 https://github.com/tyohDeveloper/engineering-standards.git
```

By the owner's rule, this project follows the latest release unless he says
otherwise.

- Roles: docs/ARCHITECTURE.md
- Profile and enforcement matrix: STANDARDS-ADOPTION.json
- Departures: docs/EXCEPTIONS.md

## Local copies

`scripts/lint/c3-*.mjs` and `c51-config.mjs` are copied unchanged, apart from
formatting, from the hub's `tests/typescript-rules`. Replace them when the adopted
release changes.

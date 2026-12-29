// Reference C-3 configuration for the TypeScript binding, scoped to PURE and DATA paths (1.8.7.0, #221 G-1).
// It merges every C-3 list into one entry per rule, because ESLint keeps only the last entry for a rule name:
// ambient globals, the environment (`process`), Node I/O modules, cryptography (1.8.4.0) and memoizers (1.8.5.0).
import {
  c3PurityRestrictedImports,
  c3PurityRules,
} from "./c3-purity-config.mjs";

const message =
  "C-3: PURE and DATA perform no I/O; reach the environment, files, network, processes and the OS through a port";

export const c3Globals = [
  "Date",
  "fetch",
  "localStorage",
  "crypto",
  "performance",
  "process",
];
// Node built-in modules that perform I/O. node:path, node:url, node:buffer and similar value modules stay allowed.
export const c3NodeModules = [
  "fs",
  "fs/promises",
  "net",
  "http",
  "https",
  "http2",
  "dgram",
  "dns",
  "dns/promises",
  "tls",
  "child_process",
  "os",
  "readline",
  "cluster",
  "worker_threads",
  "process",
  "sqlite",
];

export const c3RestrictedImports = {
  paths: [
    ...c3PurityRestrictedImports.paths,
    ...c3NodeModules
      .flatMap((name) => [`node:${name}`, name])
      .map((name) => ({ name, message, allowTypeImports: true })),
  ],
  patterns: c3PurityRestrictedImports.patterns,
};

// #239 M-2 (1.9.0.0): explicit allocation with `new` is a sign of impurity (coding core, Pure function). A function
// that keeps it disables the rule on that line with a `pure: <reason>` reason. Literals and map results stay unchecked.
// C-51 also uses no-restricted-syntax; where both apply to a path, merge the selector lists into one entry.
export const c3RestrictedSyntax = [
  {
    selector: "NewExpression",
    message:
      "C-3: `new` allocates, a sign of impurity; return scalars, or declare `pure: <reason>`",
  },
  // #264 U-1 (1.9.3.0): `memoize` reached as a member, as with a lodash default import (`_.memoize`).
  // Any call of a `.memoize` member is flagged; a local one that is not a memoizer is kept with a `pure: <reason>`.
  {
    selector:
      "CallExpression > MemberExpression.callee:matches([property.name='memoize'], [property.value='memoize'])",
    message:
      "C-3: memoization is internal state; a memoizing function in PURE or DATA needs a C-27 exception",
  },
];

export const c3Rules = {
  "no-restricted-globals": ["error", ...c3Globals],
  "no-restricted-properties": [
    "error",
    { object: "Math", property: "random" },
    ...["globalThis", "window", "self"].flatMap((object) =>
      c3Globals.map((property) => ({ object, property })),
    ),
  ],
  "no-param-reassign": c3PurityRules["no-param-reassign"],
  "@typescript-eslint/no-restricted-imports": ["error", c3RestrictedImports],
  "no-restricted-syntax": ["error", ...c3RestrictedSyntax],
};

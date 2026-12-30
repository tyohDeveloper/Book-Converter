// Reference C-3 pure-function configuration for the TypeScript binding, scoped to PURE and DATA paths (1.8.5.0).
// It merges with the cryptography imports, because ESLint keeps only the last entry for a rule name.
import { c3CryptoRestrictedImports } from "./c3-crypto-config.mjs";

const message =
  "C-3: memoization is internal state; a memoizing function in PURE or DATA needs a C-27 exception";

// Packages whose default or only export is a memoizer.
export const c3MemoizePackages = [
  "lodash.memoize",
  "memoize-one",
  "fast-memoize",
  "moize",
  "micro-memoize",
  "memoizee",
  "memoize",
  "p-memoize",
];
// Utility libraries whose `memoize` export is banned; their other exports stay allowed.
export const c3MemoizeExports = ["lodash", "lodash-es"];

export const c3PurityRestrictedImports = {
  paths: [
    ...c3CryptoRestrictedImports.paths,
    ...c3MemoizeExports.map((name) => ({
      name,
      importNames: ["memoize"],
      message,
    })),
  ],
  patterns: [
    ...c3CryptoRestrictedImports.patterns,
    {
      group: [
        ...c3MemoizePackages,
        ...c3MemoizeExports.map((name) => `${name}/memoize`),
      ],
      message,
    },
  ],
};

export const c3PurityRules = {
  // Input changes: assigning to a parameter or to a property reachable from it.
  "no-param-reassign": ["error", { props: true }],
  "@typescript-eslint/no-restricted-imports": [
    "error",
    c3PurityRestrictedImports,
  ],
};

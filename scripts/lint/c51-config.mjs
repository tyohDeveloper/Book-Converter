// Reference C-51 lint configuration for the TypeScript binding: synchronous data I/O.
// The restricted names come from the running Node, so the list follows the Node version.
import fs from "node:fs";
import childProcess from "node:child_process";

const message =
  "C-51: use the asynchronous form, or list this port as synchronous in the architecture document";
const syncNames = (module) =>
  Object.keys(module).filter((name) => name.endsWith("Sync"));
const storage = ["localStorage", "sessionStorage"];

// For @typescript-eslint/no-restricted-imports (paths option).
export const c51RestrictedImports = [
  ...["node:fs", "fs"].map((name) => ({
    name,
    importNames: ["default", ...syncNames(fs)],
    message,
    allowTypeImports: true,
  })),
  ...["node:child_process", "child_process"].map((name) => ({
    name,
    importNames: ["default", ...syncNames(childProcess)],
    message,
    allowTypeImports: true,
  })),
  // node:sqlite has no asynchronous form; a port using it is listed as synchronous.
  {
    name: "node:sqlite",
    importNames: ["DatabaseSync", "StatementSync"],
    message,
    allowTypeImports: true,
  },
];

// For no-restricted-globals and no-restricted-properties. ESLint does not merge rule options
// across config objects, so an application merges these with its C-3 lists.
export const c51RestrictedGlobals = storage.map((name) => ({ name, message }));
export const c51RestrictedProperties = ["globalThis", "window", "self"].flatMap(
  (object) => storage.map((property) => ({ object, property, message })),
);

// #221 G-2 (1.8.7.0): require(), a dynamic import() of a module C-51 bans as a namespace, and synchronous XHR.
// A computed import() specifier stays review-checked.
export const c51RestrictedSyntax = [
  {
    selector:
      "ImportExpression[source.type='Literal'][source.value=/^(node:)?(fs|child_process|sqlite)$/]",
    message,
  },
  {
    selector:
      "CallExpression[callee.property.name='open'][arguments.length>=3][arguments.2.type='Literal'][arguments.2.value=false]",
    message:
      "C-51: synchronous XMLHttpRequest blocks; pass true or use fetch through a port",
  },
];

export const c51Rules = {
  "@typescript-eslint/no-restricted-imports": [
    "error",
    { paths: c51RestrictedImports },
  ],
  "no-restricted-globals": ["error", ...c51RestrictedGlobals],
  "no-restricted-properties": ["error", ...c51RestrictedProperties],
  // L-5: a promise is awaited, never left floating.
  "@typescript-eslint/no-floating-promises": "error",
  "@typescript-eslint/no-require-imports": "error",
  "no-restricted-syntax": ["error", ...c51RestrictedSyntax],
};

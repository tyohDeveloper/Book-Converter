// Rule ids refer to engineering-standards 1.9.4.0, standards/bindings/typescript.md.
import { readFileSync } from "node:fs";
import boundaries from "eslint-plugin-boundaries";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";
import {
  c3Globals,
  c3RestrictedImports,
  c3RestrictedSyntax,
  c3Rules,
} from "./scripts/lint/c3-config.mjs";
import {
  c51RestrictedGlobals,
  c51RestrictedProperties,
  c51RestrictedSyntax,
  c51Rules,
} from "./scripts/lint/c51-config.mjs";
import { oneExport } from "./scripts/lint/one-export.mjs";

const { ports } = JSON.parse(readFileSync("sync-ports.json", "utf8"));
const syncPortFiles = ports.flatMap(({ files }) => files);

// Role paths, as docs/ARCHITECTURE.md maps them.
const code = ["server/**/*.ts", "shared/**/*.ts", "client/src/**/*.{ts,tsx}"];
const tests = ["**/*.test.{ts,tsx}", "tests/**"];
const pure = [
  "server/conversion/**/*.ts",
  "shared/**/*.ts",
  "client/src/files/*.ts",
];
const maxLines = (max) => ({
  "max-lines": ["error", { max, skipComments: true }],
});
const maxBody = (max) => ({
  "max-lines-per-function": [
    "error",
    { max, skipBlankLines: true, skipComments: true },
  ],
});
const role = (category, pattern) => ({ category, pattern });
const allow = (from, to) => ({
  from: { file: { categories: from } },
  allow: { to: { file: { categories: to } } },
});

export default tseslint.config(
  {
    ignores: [
      "dist",
      ".books",
      "coverage",
      "test-results",
      "playwright-report",
    ],
  },
  {
    linterOptions: { reportUnusedDisableDirectives: "error" },
    plugins: { app: { rules: { "one-export": oneExport } } },
  },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: code,
    ignores: [...tests, ...syncPortFiles],
    rules: c51Rules,
  },
  {
    files: code,
    ignores: tests,
    plugins: { boundaries },
    settings: {
      "import/resolver": { node: { extensions: [".ts", ".tsx", ".json"] } },
      "boundaries/include": ["server/**", "shared/**", "client/src/**"],
      "boundaries/files-single-match": true,
      "boundaries/files": [
        role("entry", [
          "server/main.ts",
          "server/read-pdf.ts",
          "server/prepare-docx.ts",
          "server/prepare-html.ts",
          "server/prepare-epub.ts",
          "client/src/main.tsx",
        ]),
        role("pure", [
          "server/conversion/**/*.ts",
          "shared/*.ts",
          "client/src/files/*.ts",
        ]),
        role("state", "server/session/*.ts"),
        role("controller", ["server/http/*.ts", "server/workflows/*.ts"]),
        role("client-platform", "client/src/session/session-key.ts"),
        role("client-controller", [
          "client/src/api/*.ts",
          "client/src/session/*.ts",
        ]),
        role("platform", "server/platform/*.ts"),
        role("view", "client/src/**/*.tsx"),
      ],
    },
    rules: {
      "app/one-export": "error",
      "boundaries/no-unknown-files": "error",
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          message: "C-2: this import goes against the role order",
          policies: [
            allow("entry", ["view", "controller", "platform", "pure"]),
            allow("view", ["view", "client-controller", "pure"]),
            allow("controller", ["controller", "state", "pure"]),
            allow("client-controller", [
              "client-controller",
              "client-platform",
              "pure",
            ]),
            allow("state", ["state", "pure"]),
            allow("pure", ["pure"]),
            // An adapter implements the port types that controllers declare.
            allow("platform", ["platform", "controller", "pure"]),
          ],
        },
      ],
      "max-params": ["error", 4],
      "max-depth": ["error", 3],
      complexity: ["error", 10],
      ...maxBody(22),
      ...maxLines(150),
    },
  },
  {
    files: pure,
    ignores: tests,
    rules: {
      ...c3Rules,
      "no-restricted-globals": ["error", ...c3Globals, ...c51RestrictedGlobals],
      "no-restricted-properties": [
        ...c3Rules["no-restricted-properties"],
        ...c51RestrictedProperties,
      ],
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [...c3RestrictedImports.paths],
          patterns: c3RestrictedImports.patterns,
        },
      ],
      "no-restricted-syntax": [
        "error",
        ...c3RestrictedSyntax,
        ...c51RestrictedSyntax,
      ],
    },
  },
  {
    files: ["client/src/**/*.tsx"],
    ignores: tests,
    extends: [reactHooks.configs.flat["recommended-latest"]],
    // BL-1: a render body may hold up to 80 lines of markup.
    rules: { ...maxBody(100), ...maxLines(250) },
  },
  {
    files: ["*.config.ts", "*.config.js"],
    rules: { "app/one-export": "off" },
  },
);

// @vitest-environment node
import { ESLint } from "eslint";
import { expect, test } from "vitest";

// Each case plants one violation, so a rule that stops working fails here.
const cases = [
  [
    "C-2 STATE imports PLATFORM",
    "server/session/planted.ts",
    'export { createDiskBlobs as x } from "../platform/create-disk-blobs.ts";',
    "boundaries/dependencies",
  ],
  [
    "C-2 CONTROLLER imports PLATFORM",
    "server/workflows/planted.ts",
    'import { emptyRoot } from "../platform/empty-root.ts";\nexport const x = emptyRoot;',
    "boundaries/dependencies",
  ],
  [
    "C-1 file without a role",
    "server/planted.ts",
    "export const x = 1;",
    "boundaries/no-unknown-files",
  ],
  [
    "C-3 PURE reads the clock",
    "server/conversion/pdf/planted.ts",
    "export const x = () => Date.now();",
    "no-restricted-globals",
  ],
  [
    "C-6 two exports",
    "server/session/planted.ts",
    "export const x = 1;\nexport const y = 2;",
    "app/one-export",
  ],
  [
    "C-51 synchronous file access",
    "server/platform/planted.ts",
    'import { readFileSync } from "node:fs";\nexport const x = readFileSync;',
    "@typescript-eslint/no-restricted-imports",
  ],
] as const;

const paths = [...new Set(cases.map(([, path]) => path))];
const eslint = new ESLint({
  overrideConfig: {
    files: ["**/*.ts"],
    languageOptions: {
      parserOptions: { projectService: { allowDefaultProject: paths } },
    },
  },
});

test.each(cases)("%s is reported", { timeout: 60_000 }, async (...planted) => {
  const [, filePath, code, rule] = planted;
  const [report] = await eslint.lintText(code, { filePath });
  expect(report?.messages.map(({ ruleId }) => ruleId)).toContain(rule);
});

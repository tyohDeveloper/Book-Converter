// C-26: every dependency has an accepted license, read from the lockfile.
// Rule text: engineering-standards 1.9.4.0, standards/coding-core.md, C-26.
import { readFile } from "node:fs/promises";

const { licenses } = JSON.parse(
  await readFile("data/accepted-licenses.json", "utf8"),
);
const accepted = new Set(licenses.map(({ id }) => id));
const { packages } = JSON.parse(await readFile("package-lock.json", "utf8"));

/** Accepts "A OR B" when one is accepted, and "A AND B" when both are. */
function isAccepted(expression) {
  return expression
    .replace(/[()]/g, "")
    .split(" OR ")
    .some((choice) => choice.split(" AND ").every((id) => accepted.has(id)));
}

const refused = Object.entries(packages)
  .filter(([path]) => path !== "")
  .filter(([, { license }]) => !isAccepted(license ?? "missing"))
  .map(([path, { license }]) => `C-26: ${path}: ${license ?? "missing"}`);

if (refused.length > 0) {
  console.error(refused.join("\n"));
  process.exitCode = 1;
}

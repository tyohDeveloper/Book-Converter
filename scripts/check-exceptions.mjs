// C-27 (BL-5): an exception past its expiry date fails the build.
// Rule text: engineering-standards 1.9.4.0, standards/baseline-rules.md, BL-5.
import { readFile } from "node:fs/promises";

const text = await readFile("docs/EXCEPTIONS.md", "utf8");
const rows = text.split("\n").filter((line) => /^\| E-\d+ \|/.test(line));
const today = new Date().toISOString().slice(0, 10);
const problems = rows.flatMap((row) => {
  const id = row.split("|")[1].trim();
  const expiry = /\| (\d{4}-\d{2}-\d{2}) \|\s*$/.exec(row)?.[1];
  if (!expiry) return [`C-27: ${id} has no expiry date`];
  return expiry < today ? [`C-27: ${id} expired on ${expiry}`] : [];
});

if (rows.length === 0) problems.push("C-27: no exceptions found to check");
if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
}

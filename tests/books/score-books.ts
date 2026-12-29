// Converts the public-domain test books and compares them with their texts.
// It needs the network the first time, so it is not part of `npm run verify`.
import { copyFile, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import testBooks from "../../data/test-books.json" with { type: "json" };
import { pdfDocumentSchema } from "../../server/conversion/pdf-html/pdf-document-schema.ts";
import { renderBlocks } from "../../server/conversion/pdf-html/render-blocks.ts";
import { createDiskBlobs } from "../../server/platform/create-disk-blobs.ts";
import { createProgramRunner } from "../../server/platform/create-program-runner.ts";
import { fetchSource } from "./fetch-source.ts";
import { readParagraphs, toWords } from "./read-paragraphs.ts";
import { testBooksSchema } from "./test-books-schema.ts";

async function convert(pdf: string): Promise<readonly string[]> {
  const directory = await mkdtemp(join(tmpdir(), "book-converter-books-"));
  const [input, output] = [join(directory, "0.pdf"), join(directory, "out")];
  await copyFile(pdf, input);
  const args = [input, output];
  const plan = { program: "read-pdf", args, successCodes: [0] } as const;
  const signal = AbortSignal.timeout(120_000);
  await createProgramRunner().run(plan, directory, signal);
  const report = await createDiskBlobs(directory).readJson(output);
  await rm(directory, { recursive: true });
  if (!report.ok) throw new Error(report.failure.message);
  const html = renderBlocks(pdfDocumentSchema.parse(report.value));
  const text = html.replace(/<[^>]+>/g, "").replaceAll("&amp;", "&");
  return text.split("\n").map(toWords);
}

for (const { title, pdf, text, minimumWhole } of testBooksSchema.parse(
  testBooks,
).books) {
  const source = await readFile(await fetchSource(text), "latin1");
  const long = readParagraphs(source).filter((p) => p.split(" ").length >= 25);
  const converted = new Set(await convert(await fetchSource(pdf)));
  const whole = long.filter((paragraph) => converted.has(paragraph)).length;
  const share = whole / long.length;
  const isGood = share >= minimumWhole;
  const score = `${String(whole)}/${String(long.length)} whole`;
  console.log(
    `${isGood ? "ok  " : "FAIL"} ${title}: ${score}, ${(share * 100).toFixed(1)}%`,
  );
  if (!isGood) process.exitCode = 1;
}

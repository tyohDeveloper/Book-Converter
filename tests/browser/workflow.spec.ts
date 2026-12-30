import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { makeDocx } from "../make-docx.ts";
import { makeEpub } from "../make-epub.ts";
import { makePdf } from "../make-pdf.ts";
import { makeTextPdf } from "../make-text-pdf.ts";

const pdf = (name: string, pages: number) => ({
  name,
  mimeType: "application/pdf",
  buffer: makePdf(pages),
});

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.length])).toEqual([]);
}

async function expectUniqueIds(page: Page) {
  const ids = await page
    .locator("[data-testid]")
    .evaluateAll((all) => all.map((node) => node.getAttribute("data-testid")));
  expect(new Set(ids).size).toBe(ids.length);
}

/** Opens the page, taking over whatever an earlier test left. */
async function open(page: Page) {
  await page.goto("/");
  const gate = page.getByTestId("button-session-start");
  const upload = page.getByTestId("input-files-upload");
  await expect(gate.or(upload)).toBeVisible();
  if (await gate.isVisible()) await gate.click();
  await expect(upload).toBeVisible();
}

async function cleanUp(page: Page) {
  await page.getByTestId("button-cleanup-open").click();
  await page.getByTestId("button-cleanup-confirm").click();
  await expect(page.getByTestId("text-files-empty")).toBeVisible();
}

test("upload, combine, reload, download, clean up", async ({ page }) => {
  await open(page);
  await expectAccessible(page);
  const upload = page.getByTestId("input-files-upload");
  await upload.setInputFiles([pdf("One.pdf", 1), pdf("Two.pdf", 2)]);
  const list = page.getByTestId("panel-files-list");
  await expect(list).toContainText("Two.pdf");
  await page.getByRole("checkbox", { name: /Two/ }).check();
  await page.getByRole("checkbox", { name: /One/ }).check();
  await expect(page.getByTestId("display-tools-order")).toHaveText(
    "Two.pdfOne.pdf",
  );
  await page.getByTestId("input-tools-name").fill("Both");
  await expectAccessible(page);
  await expectUniqueIds(page);
  await page.getByTestId("button-tools-combine").click();
  await expect(page.getByTestId("display-job-status")).toHaveText(
    "Created Both.pdf.",
  );
  await page.reload();
  await expect(list).toContainText("Both.pdf");
  const saved = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download Both.pdf" }).click();
  expect((await saved).suggestedFilename()).toBe("Both.pdf");
  await page.getByTestId("button-cleanup-open").click();
  await expect(page.getByTestId("text-cleanup-explanation")).toContainText(
    "This frees",
  );
  await expectAccessible(page);
  await page.getByTestId("button-cleanup-cancel").click();
  await expect(list).toContainText("One.pdf");
  await cleanUp(page);
});

test("converts one PDF to HTML", async ({ page }) => {
  await open(page);
  const text = makeTextPdf([[{ text: "A short book.", x: 40, y: 440 }]]);
  const upload = page.getByTestId("input-files-upload");
  await upload.setInputFiles({ ...pdf("Short.pdf", 1), buffer: text });
  await expect(page.getByTestId("button-html-convert")).toBeDisabled();
  await page.getByRole("checkbox", { name: /Short/ }).check();
  await page.getByTestId("button-html-convert").click();
  await expect(page.getByTestId("display-job-status")).toHaveText(
    "Created Short.html.",
  );
  await expectAccessible(page);
  await cleanUp(page);
});

test("converts all PDFs, one HTML file for each", async ({ page }) => {
  await open(page);
  const files = ["One", "Two", "Three"].map((name) => ({
    ...pdf(`${name}.pdf`, 1),
    buffer: makeTextPdf([[{ text: `Chapter ${name}.`, x: 40, y: 440 }]]),
  }));
  await page.getByTestId("input-files-upload").setInputFiles(files);
  await page.getByTestId("button-files-all-pdf").click();
  await page.getByTestId("button-html-convert").click();
  await expect(page.getByTestId("display-job-status")).toHaveText(
    "3 of 3 files converted.",
  );
  const list = page.getByTestId("panel-files-list");
  await expect(list.getByRole("listitem")).toHaveCount(6);
  await expect(page.getByTestId("button-files-all-html")).toContainText("(3)");
  await expectAccessible(page);
  await page.getByTestId("button-files-all-html").click();
  const download = page.waitForEvent("download");
  await page.getByTestId("button-files-download-selected").click();
  expect((await download).suggestedFilename()).toBe("Book files.zip");
  await page.getByTestId("button-files-none").click();
  await expect(page.getByTestId("button-html-convert")).toBeDisabled();
  await cleanUp(page);
});

test("shrinks a PDF from its own picker, or a selected one", async ({
  page,
}) => {
  await open(page);
  const picker = page.getByTestId("input-shrink-file");
  await picker.setInputFiles(pdf("Large.pdf", 600));
  const status = page.getByTestId("display-job-status");
  await expect(status).toContainText("Created Large-compressed.pdf");
  const list = page.getByTestId("panel-files-list");
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await expectAccessible(page);
  await page
    .getByTestId("input-files-upload")
    .setInputFiles(pdf("Kept.pdf", 600));
  await expect(page.getByTestId("button-shrink-selected")).toBeDisabled();
  await page.getByRole("checkbox", { name: /Kept/ }).check();
  await page.getByTestId("button-shrink-selected").click();
  await expect(status).toContainText("Created Kept-compressed.pdf");
  await cleanUp(page);
});

test("converts one Word file to HTML", async ({ page }) => {
  await open(page);
  const body = "<w:p><w:r><w:t>A short book.</w:t></w:r></w:p>";
  const upload = page.getByTestId("input-files-upload");
  await upload.setInputFiles({
    name: "Short.docx",
    mimeType: "application/octet-stream",
    buffer: makeDocx(body),
  });
  await expect(page.getByTestId("button-html-convert")).toBeDisabled();
  await page.getByRole("checkbox", { name: /Short/ }).check();
  await page.getByTestId("button-html-convert").click();
  await expect(page.getByTestId("display-job-status")).toHaveText(
    "Created Short.html.",
  );
  await expectAccessible(page);
  await cleanUp(page);
});

test("turns a Word file into HTML, and that into an EPUB", async ({ page }) => {
  await open(page);
  await page.getByTestId("input-files-upload").setInputFiles({
    name: "Short.docx",
    mimeType: "application/octet-stream",
    buffer: makeDocx("<w:p><w:r><w:t>A short book.</w:t></w:r></w:p>"),
  });
  await expect(page.getByTestId("button-epub-make")).toBeDisabled();
  await page.getByRole("checkbox", { name: /Short.docx/ }).check();
  await page.getByTestId("button-html-convert").click();
  await expect(page.getByTestId("button-epub-make")).toBeDisabled();
  await page.getByRole("checkbox", { name: /Short.html/ }).check();
  await page.getByTestId("input-epub-title").fill("A Short Book");
  await page.getByTestId("input-epub-author").fill("A. Writer");
  await expectAccessible(page);
  await page.getByTestId("button-epub-make").click();
  await expect(page.getByTestId("display-job-status")).toHaveText(
    "Created Short.epub with title “A Short Book” and author “A. Writer”.",
  );
  await expectUniqueIds(page);
  await cleanUp(page);
});

test("turns an EPUB into HTML", async ({ page }) => {
  await open(page);
  await page.getByTestId("input-files-upload").setInputFiles({
    name: "Book.epub",
    mimeType: "application/epub+zip",
    buffer: makeEpub({}),
  });
  await expect(page.getByTestId("button-html-convert")).toBeDisabled();
  await page.getByRole("checkbox", { name: /Book.epub/ }).check();
  await page.getByTestId("button-html-convert").click();
  await expect(page.getByTestId("display-job-status")).toContainText(
    "Created Book.html with title “Life & Times”",
  );
  await expectAccessible(page);
  await cleanUp(page);
});

test("a second window is told, and can take over", async ({
  page,
  browser,
}) => {
  await open(page);
  await page.getByTestId("input-files-upload").setInputFiles(pdf("A.pdf", 1));
  await expect(page.getByTestId("panel-files-list")).toContainText("A.pdf");
  const context = await browser.newContext();
  const other = await context.newPage();
  await other.goto("/");
  const gate = other.getByTestId("panel-session-gate");
  await expect(gate).toContainText("in use");
  await expectAccessible(other);
  await other.getByTestId("button-session-start").click();
  await expect(other.getByTestId("text-files-empty")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("panel-session-gate")).toContainText("ended");
  await cleanUp(other);
  await context.close();
});

test("a refused file says why", async ({ page }) => {
  await open(page);
  const fake = { ...pdf("Fake.pdf", 1), buffer: Buffer.from("not a pdf") };
  await page.getByTestId("input-files-upload").setInputFiles(fake);
  await expect(page.getByTestId("text-workspace-error")).toContainText(
    "Fake.pdf is not a supported",
  );
  await expectAccessible(page);
});

test("cleanup works from the keyboard", async ({ page }) => {
  await open(page);
  await page.getByTestId("button-cleanup-open").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("panel-cleanup-confirm")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("panel-cleanup-confirm")).toBeHidden();
  await expect(page.getByTestId("button-cleanup-open")).toBeFocused();
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`${colorScheme} colors and a narrow screen`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page);
    const name = `${"long-name-".repeat(12)}.pdf`;
    await page.getByTestId("input-files-upload").setInputFiles(pdf(name, 1));
    await expect(page.getByTestId("panel-files-list")).toContainText(name);
    await expectAccessible(page);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await page.screenshot({
      path: `test-results/${colorScheme}.png`,
      fullPage: true,
    });
    await cleanUp(page);
  });
}

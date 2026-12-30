// @vitest-environment node
import { execFile } from "node:child_process";
import { once } from "node:events";
import { mkdir, readdir, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { strFromU8, unzipSync } from "fflate";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import type { Programs } from "../server/workflows/ports.ts";
import { makeDocx } from "./make-docx.ts";
import { makeEpub } from "./make-epub.ts";
import { makePdf } from "./make-pdf.ts";
import { makeTextPdf } from "./make-text-pdf.ts";
import { startTestServer } from "./start-test-server.ts";

type TestServer = Awaited<ReturnType<typeof startTestServer>>;
let server: TestServer;
const run = promisify(execFile);
const upload = (name: string, content: Buffer) =>
  server.call("POST", `files?${name}`, content);
const filesOnDisk = async () => {
  const entries = await readdir(server.root, { recursive: true });
  const details = await Promise.all(
    entries.map((entry) => stat(join(server.root, entry))),
  );
  return details.filter((entry) => entry.isFile()).length;
};

/** A program that runs until it is stopped. */
const endless: Programs = {
  run: async (_plan, _directory, signal) => {
    if (!signal.aborted) await once(signal, "abort");
    const failure = { code: "cancelled", message: "Stopped." } as const;
    return { ok: false, failure };
  },
};
const restart = async (programs?: Programs) => {
  await server.stop();
  server = await startTestServer(programs);
  await server.open();
};

beforeEach(async () => {
  server = await startTestServer();
  await server.open();
});
afterEach(() => server.stop());

describe("files", () => {
  test("uploads, renames, downloads and deletes", async () => {
    const pdf = makePdf(1);
    const { files } = await server.view(upload("Книга.pdf", pdf));
    const [file] = files;
    expect(file).toMatchObject({ name: "Книга.pdf", kind: "pdf" });
    const path = `files/${file?.id ?? ""}`;
    const renamed = await server.view(
      server.call("PATCH", path, { name: "../New.pdf" }),
    );
    expect(renamed.files[0]?.name).toBe("New.pdf");
    const download = await server.call("GET", path);
    expect(download.headers.get("content-type")).toBe(
      "application/octet-stream",
    );
    expect(Buffer.from(await download.arrayBuffer()).equals(pdf)).toBe(true);
    const after = await server.view(server.call("DELETE", path));
    expect(after.files).toEqual([]);
    expect(await filesOnDisk()).toBe(0);
  });
  test("content shared by two files stays until both are deleted", async () => {
    await upload("a.pdf", makePdf(1));
    const { files } = await server.view(upload("b.pdf", makePdf(1)));
    expect(await filesOnDisk()).toBe(1);
    await server.call("DELETE", `files/${files[0]?.id ?? ""}`);
    const kept = await server.call("GET", `files/${files[1]?.id ?? ""}`);
    expect(kept.status).toBe(200);
  });
  test("refused uploads leave nothing on disk", async () => {
    expect((await upload("a.pdf", Buffer.from("not a pdf"))).status).toBe(415);
    expect((await upload("a.exe", Buffer.from("MZ"))).status).toBe(415);
    expect((await upload("a.css", Buffer.alloc(20_001))).status).toBe(413);
    expect((await upload("", makePdf(1))).status).toBe(400);
    expect(await filesOnDisk()).toBe(0);
  });
  test("the session limit counts every file", async () => {
    expect((await upload("a.css", Buffer.alloc(20_000, "a"))).status).toBe(200);
    expect((await upload("b.css", Buffer.alloc(10_001, "b"))).status).toBe(413);
    expect((await upload("c.css", Buffer.alloc(10_000, "c"))).status).toBe(200);
  });
});

describe("scope-routes (C-10)", () => {
  test.each([
    ["GET", "session"],
    ["GET", "storage"],
    ["POST", "cleanup"],
    ["POST", "files?a.pdf"],
    ["POST", "shrink?a.pdf"],
    ["GET", "files/x"],
    ["PATCH", "files/x"],
    ["DELETE", "files/x"],
    ["DELETE", "job"],
  ])("%s %s needs the live session", async (method, path) => {
    for (const id of ["", "default-session", "../../etc"]) {
      server.setSessionId(id);
      expect((await server.call(method, path, {})).status).toBe(410);
    }
  });
  test("a second window is told, and can take over", async () => {
    await upload("a.pdf", makePdf(1));
    const first = server.getSessionId();
    expect(await server.open()).toBe(409);
    expect(await server.open(true)).toBe(200);
    expect(server.getSessionId()).not.toBe(first);
    expect((await server.view(server.call("GET", "session"))).files).toEqual(
      [],
    );
    server.setSessionId(first);
    expect((await server.call("GET", "session")).status).toBe(410);
  });
});

describe("cleanup", () => {
  test("deletes everything, including files no session lists", async () => {
    await upload("a.pdf", makePdf(1));
    await mkdir(join(server.root, "old-session/files"), { recursive: true });
    await writeFile(join(server.root, "old-session/files/left"), "12345");
    const used = await server.call("GET", "storage");
    expect(await used.json()).toEqual({ bytes: makePdf(1).length + 5 });
    const after = await server.view(server.call("POST", "cleanup", {}));
    expect(after).toEqual({ files: [], job: null });
    expect(await readdir(server.root)).toEqual([]);
    expect((await upload("b.pdf", makePdf(1))).status).toBe(200);
  });
  test("stops a running conversion first", async () => {
    await restart(endless);
    const { files } = await server.view(upload("a.pdf", makePdf(1)));
    const request = { operation: "compress", fileId: files[0]?.id };
    await server.call("POST", "job", request);
    const after = await server.view(server.call("POST", "cleanup", {}));
    expect(after).toEqual({ files: [], job: null });
    expect(await readdir(server.root)).toEqual([]);
  });
});

describe("jobs", () => {
  test("one at a time, and cancel stops it", async () => {
    await restart(endless);
    const { files } = await server.view(upload("a.pdf", makePdf(1)));
    const request = { operation: "compress", fileId: files[0]?.id };
    expect((await server.call("POST", "job", request)).status).toBe(200);
    expect((await server.call("POST", "job", request)).status).toBe(409);
    const after = await server.view(server.call("DELETE", "job"));
    expect(after.job?.status).toBe("cancelled");
    expect(await filesOnDisk()).toBe(1);
  });
  test("rejects a malformed request", async () => {
    const bad = { operation: "combine", fileIds: ["x"], name: "n" };
    expect((await server.call("POST", "job", bad)).status).toBe(400);
    expect((await server.call("POST", "job", { operation: "x" })).status).toBe(
      400,
    );
  });
  test("qpdf combines PDFs in the order given", async () => {
    await upload("a.pdf", makePdf(1));
    const { files } = await server.view(upload("b.pdf", makePdf(2)));
    const fileIds = files.map(({ id }) => id).reverse();
    const request = { operation: "combine", fileIds, name: "Both" };
    await server.call("POST", "job", request);
    const { files: all, job } = await server.finishJob();
    expect(job).toMatchObject({ status: "succeeded" });
    const output = all.find(({ origin }) => origin === "output");
    expect(output?.name).toBe("Both.pdf");
    const response = await server.call("GET", `files/${output?.id ?? ""}`);
    const path = join(server.root, "check.pdf");
    await writeFile(path, Buffer.from(await response.arrayBuffer()));
    const { stdout } = await run("qpdf", ["--show-npages", path]);
    expect(stdout.trim()).toBe("3");
  });
  test("many files are converted one by one, and a damaged one is named", async () => {
    const text = (words: string) =>
      makeTextPdf([[{ text: words, x: 40, y: 440 }]]);
    await upload("1.pdf", text("First."));
    await upload("2.pdf", Buffer.from("%PDF-1.4 broken"));
    const { files } = await server.view(upload("3.pdf", text("Third.")));
    const requests = files.map(({ id }) => ({
      operation: "pdf-to-html",
      fileId: id,
    }));
    const started = await server.view(server.call("POST", "job", requests));
    expect(started.job).toMatchObject({ done: 0, total: 3 });
    const { files: after, job } = await server.finishJob();
    expect(job).toMatchObject({
      status: "succeeded",
      message: "2 of 3 files converted.",
      done: 3,
      failures: [{ name: "2.pdf" }],
    });
    expect(after.slice(3).map(({ name }) => name)).toEqual([
      "1.html",
      "3.html",
    ]);
  });
  test("several files download as one ZIP, each under a name of its own", async () => {
    await upload("a.html", Buffer.from("one"));
    const { files } = await server.view(upload("A.html", Buffer.from("two")));
    const fileIds = files.map(({ id }) => id);
    const response = await server.call("POST", "download", { fileIds });
    const parts = unzipSync(new Uint8Array(await response.arrayBuffer()));
    const texts = Object.entries(parts).map(([k, v]) => [k, strFromU8(v)]);
    expect(texts).toEqual([
      ["a.html", "one"],
      ["A (2).html", "two"],
    ]);
    const missing = { fileIds: ["00000000-0000-4000-8000-000000000000"] };
    expect((await server.call("POST", "download", missing)).status).toBe(404);
  });
  test("cancelling many files stops the ones that wait", async () => {
    await restart(endless);
    await upload("1.pdf", makePdf(1));
    const { files } = await server.view(upload("2.pdf", makePdf(2)));
    const requests = files.map(({ id }) => ({
      operation: "pdf-to-html",
      fileId: id,
    }));
    await server.call("POST", "job", requests);
    const { job } = await server.view(server.call("DELETE", "job"));
    expect(job).toMatchObject({
      status: "cancelled",
      message: "Cancelled. 0 of 2 files converted.",
    });
  });
  test("a PDF is shrunk without being kept", async () => {
    const pdf = makePdf(600);
    expect(pdf.length).toBeGreaterThan(20_000);
    await server.call("POST", "shrink?Big.pdf", pdf);
    const { files, job } = await server.finishJob();
    expect(job?.message).toMatch(
      /^Created Big-compressed\.pdf, \d+% smaller\.$/,
    );
    expect(files).toHaveLength(1);
    expect(files[0]).toMatchObject({ kind: "pdf", origin: "output" });
    expect(files[0]?.bytes).toBeLessThan(pdf.length);
    expect(await filesOnDisk()).toBe(1);
    const response = await server.call("GET", `files/${files[0]?.id ?? ""}`);
    const path = join(server.root, "check.pdf");
    await writeFile(path, Buffer.from(await response.arrayBuffer()));
    const { stdout } = await run("qpdf", ["--show-npages", path]);
    expect(stdout.trim()).toBe("600");
  });
  test("a refused, failed or cancelled PDF leaves nothing behind", async () => {
    const shrink = (name: string, content: Buffer) =>
      server.call("POST", `shrink?${name}`, content);
    expect((await shrink("a.css", Buffer.from("a"))).status).toBe(415);
    expect((await shrink("a.pdf", Buffer.from("no"))).status).toBe(415);
    expect((await shrink("a.pdf", Buffer.alloc(200_001))).status).toBe(413);
    expect(await filesOnDisk()).toBe(0);
    await shrink("a.pdf", Buffer.from("%PDF-1.4 broken"));
    expect((await server.finishJob()).job?.status).toBe("failed");
    expect(await filesOnDisk()).toBe(0);
    await restart(endless);
    expect((await shrink("a.pdf", makePdf(1))).status).toBe(200);
    expect((await shrink("b.pdf", makePdf(2))).status).toBe(409);
    expect(await filesOnDisk()).toBe(1);
    await server.call("DELETE", "job");
    expect(await filesOnDisk()).toBe(0);
  });
  test("a shrunken PDF is kept only when it is smaller", async () => {
    const { files } = await server.view(upload("a.pdf", makePdf(1)));
    const request = { operation: "compress", fileId: files[0]?.id };
    await server.call("POST", "job", request);
    const { files: after, job } = await server.finishJob();
    expect(job).toMatchObject({ status: "succeeded" });
    expect(job?.message).toContain("smaller");
    expect(after).toHaveLength(1);
  });
  test("a PDF becomes HTML, with a paragraph joined over the page", async () => {
    const full = "It was the best of times and the worst of times and so it";
    const page = (texts: string[]) =>
      texts.map((text, index) => ({ text, x: 40, y: 440 - index * 12 }));
    const pdf = makeTextPdf([
      page(Array.from({ length: 30 }, () => full)),
      page([full, "went on to the end."]),
    ]);
    const { files } = await server.view(upload("Book.pdf", pdf));
    const request = { operation: "pdf-to-html", fileId: files[0]?.id };
    await server.call("POST", "job", request);
    const { files: after, job } = await server.finishJob();
    expect(job?.message).toBe("Created Book.html.");
    const output = after.find(({ origin }) => origin === "output");
    expect(output).toMatchObject({ name: "Book.html", kind: "html" });
    const response = await server.call("GET", `files/${output?.id ?? ""}`);
    const html = await response.text();
    expect(html.match(/<p>/g)).toHaveLength(1);
    expect(html).toContain("and so it went on to the end.</p>");
  });
  test("a running header that changes with the chapter is left out", async () => {
    const line = "It was the best of times and the worst of times and so it";
    const page = (header: string) => [
      { text: header, x: 120, y: 480 },
      ...Array.from({ length: 10 }, (_, row) => row).map((row) => ({
        text: line,
        x: 40,
        y: 440 - row * 12,
      })),
    ];
    const titles = ["ONE", "TWO", "THREE"];
    const pages = titles.flatMap((title) => [
      page("THE WHOLE BOOK"),
      page(`CHAPTER ${title}`),
    ]);
    const { files } = await server.view(upload("Book.pdf", makeTextPdf(pages)));
    const request = { operation: "pdf-to-html", fileId: files[0]?.id };
    await server.call("POST", "job", request);
    const { files: after } = await server.finishJob();
    const output = after.find(({ origin }) => origin === "output");
    const response = await server.call("GET", `files/${output?.id ?? ""}`);
    const html = await response.text();
    expect(html).not.toMatch(/WHOLE BOOK|CHAPTER/);
    expect(html.match(/<p>/g)).toHaveLength(1);
  });
  test("a picture in a PDF is part of the HTML page", async () => {
    // One black pixel, stretched to 90 by 60 points.
    const drawing =
      "q 90 0 0 60 100 200 cm BI /W 1 /H 1 /CS /G /BPC 8 /F /AHx ID 00> EI Q";
    const text = [{ text: "A short book.", x: 40, y: 440 }];
    const pdf = makeTextPdf([text], drawing);
    const { files } = await server.view(upload("Book.pdf", pdf));
    const request = { operation: "pdf-to-html", fileId: files[0]?.id };
    await server.call("POST", "job", request);
    const { files: after } = await server.finishJob();
    const output = after.find(({ origin }) => origin === "output");
    const response = await server.call("GET", `files/${output?.id ?? ""}`);
    const html = await response.text();
    // The picture and 2 points around it, at 96 pixels to 72 points.
    expect(html).toMatch(
      /<img src="data:image\/png;base64,iVBOR[^"]+" width="125" height="85"/,
    );
  });
  test("a PDF without text says so", async () => {
    const { files } = await server.view(upload("scan.pdf", makePdf(1)));
    const request = { operation: "pdf-to-html", fileId: files[0]?.id };
    await server.call("POST", "job", request);
    const { job } = await server.finishJob();
    expect(job).toMatchObject({ status: "failed" });
    expect(job?.message).toContain("scan");
  });
  test("a damaged PDF fails with a message and leaves no work files", async () => {
    await upload("a.pdf", Buffer.from("%PDF-1.4 broken"));
    const { files } = await server.view(upload("b.pdf", makePdf(1)));
    const fileIds = files.map(({ id }) => id);
    await server.call("POST", "job", {
      operation: "combine",
      fileIds,
      name: "n",
    });
    const { job } = await server.finishJob();
    expect(job?.status).toBe("failed");
    expect(await filesOnDisk()).toBe(2);
  });
});

describe("Word files", () => {
  const run = (text: string) => `<w:r><w:t>${text}</w:t></w:r>`;
  const paragraph = (text: string, properties = "") =>
    `<w:p><w:pPr>${properties}</w:pPr>${run(text)}</w:p>`;
  const styled = (style: string, text: string) =>
    paragraph(text, `<w:pStyle w:val="${style}"/>`);
  const numbered = (text: string) =>
    paragraph(
      text,
      '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>',
    );
  const convert = async (docx: Buffer) => {
    const { files } = await server.view(upload("Book.docx", docx));
    const request = { operation: "docx-to-html", fileId: files[0]?.id };
    await server.call("POST", "job", request);
    const { files: after, job } = await server.finishJob();
    const output = after.find(({ origin }) => origin === "output");
    const response = await server.call("GET", `files/${output?.id ?? ""}`);
    return { job, output, html: await response.text() };
  };

  test("keep their title, headings, quotes and list numbers", async () => {
    const { job, output, html } = await convert(
      makeDocx(
        [
          styled("Title", "The Book"),
          styled("Subtitle", "A tale"),
          styled("Heading1", "One"),
          styled("Chapter", "Two"),
          styled("Quote", "Quoted."),
          numbered("first"),
          paragraph("Between."),
          numbered("second"),
        ].join(""),
      ),
    );
    expect(job?.message).toBe("Created Book.html.");
    expect(output).toMatchObject({ name: "Book.html", kind: "html" });
    expect(html).toContain('<h1 class="title">The Book</h1>');
    expect(html).toContain("A tale");
    expect(html).toMatch(/<h1[^>]*>One<\/h1>/);
    expect(html).toMatch(/<h1[^>]*>Two<\/h1>/);
    expect(html).toMatch(/<blockquote>\s*<p>Quoted\.<\/p>/);
    expect(html).toContain('start="2"');
  });
  test("keep inserted text, notes, equations and pictures", async () => {
    const equation =
      '<m:oMath xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"><m:r><m:t>x</m:t></m:r></m:oMath>';
    const drawing = "http://schemas.openxmlformats.org/drawingml/2006";
    const picture = `<w:drawing><wp:inline><wp:extent cx="9525" cy="9525"/><wp:docPr id="1" name="p" descr="A red dot"/><a:graphic xmlns:a="${drawing}/main"><a:graphicData uri="${drawing}/picture"><pic:pic xmlns:pic="${drawing}/picture"><pic:blipFill><a:blip r:embed="picture"/></pic:blipFill></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing>`;
    const body = `<w:p>${run("Start ")}<w:ins w:id="1" w:author="a">${run("added")}</w:ins><w:del w:id="2" w:author="a"><w:r><w:delText>gone</w:delText></w:r></w:del><w:r><w:footnoteReference w:id="2"/></w:r>${equation}<w:r>${picture}</w:r></w:p>`;
    const { html } = await convert(
      makeDocx(body, { footnote: "The note.", picture: Buffer.from("png") }),
    );
    expect(html).toContain("Start added");
    expect(html).not.toContain("gone");
    expect(html).toContain("The note.");
    expect(html).toContain('href="#fn1"');
    expect(html).toContain('href="#fnref1"');
    expect(html).toContain("<math");
    expect(html).toContain('src="data:image/png;base64,cG5n"');
    expect(html).toContain('alt="A red dot"');
  });
  test("keep web links and lose links that run scripts", async () => {
    const link = (index: number, text: string) =>
      `<w:p><w:hyperlink r:id="link${String(index)}">${run(text)}</w:hyperlink></w:p>`;
    const { html } = await convert(
      makeDocx(link(0, "web") + link(1, "bad") + paragraph("&lt;script&gt;"), {
        links: ["https://example.org/", "javascript:alert(1)"],
      }),
    );
    expect(html).toContain('<a href="https://example.org/">web</a>');
    expect(html).toContain("bad");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("<script");
  });
  test("keep text in text boxes, fields and custom XML", async () => {
    const box = `<w:txbxContent>${paragraph("In a box.")}</w:txbxContent>`;
    const { html } = await convert(
      makeDocx(
        `<w:p>${run("Figure ")}<w:fldSimple w:instr=" SEQ Figure ">${run("7")}</w:fldSimple><w:r><w:pict>${box}</w:pict></w:r></w:p><w:customXml w:element="x">${paragraph("Tagged.")}</w:customXml>`,
      ),
    );
    expect(html).toMatch(
      /<p>Figure 7<\/p>\s*<p>In a box\.<\/p>\s*<p>Tagged\.<\/p>/,
    );
  });
  test("keep every table cell when the first row is short", async () => {
    const cell = (text: string) => `<w:tc>${paragraph(text)}</w:tc>`;
    const { html } = await convert(
      makeDocx(
        `<w:tbl><w:tblPr/><w:tr>${cell("Wide")}</w:tr><w:tr>${cell("1")}${cell("2")}${cell("3")}</w:tr></w:tbl><w:p/>`,
      ),
    );
    expect(html).toMatch(/<td>1<\/td>\s*<td>2<\/td>\s*<td>3<\/td>/);
  });
  test("give the page their title, author and language", async () => {
    const properties =
      "<dc:title>Life &amp; Times</dc:title><dc:creator>A. Writer</dc:creator><dc:language>fr-FR</dc:language>";
    const { html } = await convert(makeDocx(paragraph("Text"), { properties }));
    expect(html).toContain('<html lang="fr-FR">');
    expect(html).toContain('<meta name="author" content="A. Writer">');
    expect(html).toContain("<title>Life &amp; Times</title>");
    await server.call("POST", "cleanup", {});
    const plain = await convert(makeDocx(paragraph("Text")));
    expect(plain.html).toContain("<title>Book</title>");
  });
  test("say why when they are empty, damaged or not Word files", async () => {
    const empty = await convert(makeDocx("<w:p/>"));
    expect(empty.job?.message).toContain("nothing that can be converted");
    await server.call("POST", "cleanup", {});
    const damaged = await convert(Buffer.from("PK broken"));
    expect(damaged.job?.message).toContain("Word file could not be processed");
    const { files } = await server.view(upload("a.pdf", makePdf(1)));
    const fileId = files.find(({ kind }) => kind === "pdf")?.id;
    const request = { operation: "docx-to-html", fileId };
    const refused = await server.call("POST", "job", request);
    expect(await refused.text()).toContain("not a Word file");
  });
});

describe("EPUBs", () => {
  const convert = async (name: string, page: string | Buffer, details = {}) => {
    const { files } = await server.view(upload(name, Buffer.from(page)));
    const blank = { title: "", author: "", language: "", coverId: null };
    const request = { operation: "make-epub", fileId: files[0]?.id };
    await server.call("POST", "job", { ...request, ...blank, ...details });
    const { files: after, job } = await server.finishJob();
    const output = after.find(({ origin }) => origin === "output");
    const response = await server.call("GET", `files/${output?.id ?? ""}`);
    const parts = unzipSync(new Uint8Array(await response.arrayBuffer()));
    const read = (path: string) =>
      strFromU8(parts[`EPUB/${path}`] ?? Buffer.of());
    return { job, output, read, names: Object.keys(parts) };
  };

  test("have chapters, contents, links, pictures and details", async () => {
    const picture = `<img alt="Dot" src="data:image/png;base64,${Buffer.from("png").toString("base64")}">`;
    const page = `<html lang="en"><title>Page</title><h1>Book</h1><h2>One</h2><p>See <a href="#two">two</a>.</p><h2 id="two">Two</h2><p>${picture}</p></html>`;
    const { job, output, read, names } = await convert("Book.html", page, {
      title: "Life & *Times*",
      author: "A. Writer",
      language: "en-GB",
    });
    expect(job?.message).toBe(
      "Created Book.epub with title “Life & *Times*” and author “A. Writer”.",
    );
    expect(output).toMatchObject({ name: "Book.epub", kind: "epub" });
    expect(names[0]).toBe("mimetype");
    expect(read("content.opf")).toContain("Life &amp; *Times*</dc:title>");
    expect(read("content.opf")).toContain("A. Writer</dc:creator>");
    expect(read("content.opf")).toContain("en-GB</dc:language>");
    expect(read("nav.xhtml")).toMatch(/One[^]*Two/);
    expect(read("text/ch002.xhtml")).toContain('href="ch003.xhtml#two"');
    expect(read("text/ch003.xhtml")).toMatch(/<img[^>]*alt="Dot"/);
    expect(read("media/file0.png")).toBe("png");
  });
  test("take their details from the page, unless the user gives them", async () => {
    const page =
      '<html lang="fr-FR"><meta name="author" content="A. Writer"><title>Life &amp; Times</title><p>Text</p></html>';
    const { job, read } = await convert("Book.html", page);
    expect(job?.message).toContain(
      "title “Life & Times” and author “A. Writer”",
    );
    expect(read("content.opf")).toContain("fr-FR</dc:language>");
    await server.call("POST", "cleanup", {});
    const mine = await convert("Book.html", page, { author: "Me" });
    expect(mine.job?.message).toContain("title “Life & Times” and author “Me”");
  });
  test("show a cover", async () => {
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==",
      "base64",
    );
    const { files } = await server.view(upload("Cover.png", png));
    const coverId = files[0]?.id;
    const { files: both } = await server.view(
      upload("Book.html", Buffer.from("<p>Text</p>")),
    );
    const details = { title: "", author: "", language: "", coverId };
    const request = { operation: "make-epub", fileId: both[1]?.id };
    await server.call("POST", "job", { ...request, ...details });
    const { files: after, job } = await server.finishJob();
    expect(job?.message).toContain("Created Book.epub");
    const response = await server.call("GET", `files/${after[2]?.id ?? ""}`);
    const parts = unzipSync(new Uint8Array(await response.arrayBuffer()));
    const opf = strFromU8(parts["EPUB/content.opf"] ?? Buffer.of());
    expect(opf).toMatch(/<item[^>]*properties="cover-image"[^>]*image\/png/);
  });
  test("never take in files from the server, and say what is missing", async () => {
    const secret = join(server.root, "secret.png");
    await writeFile(secret, "secret");
    const { job, names } = await convert(
      "a.xhtml",
      `<html><head><title/></head><body><p><a id="x"/>Text<img src="${secret}"/><object data="${secret}"/></p></body></html>`,
    );
    expect(job?.message).toContain("1 picture was left out");
    expect(names.filter((name) => name.includes("media"))).toEqual([]);
  });
  test("need an HTML file and a possible language", async () => {
    const { files } = await server.view(upload("a.pdf", makePdf(1)));
    const request = { operation: "make-epub", fileId: files[0]?.id };
    const details = { title: "", author: "", language: "", coverId: null };
    const refused = await server.call("POST", "job", {
      ...request,
      ...details,
    });
    expect(await refused.text()).toContain("not an HTML file");
    const bad = { ...request, ...details, language: "English!" };
    expect((await server.call("POST", "job", bad)).status).toBe(400);
  });
});

describe("EPUBs to read", () => {
  const convert = async (parts: Readonly<Record<string, string>>) => {
    const { files } = await server.view(upload("Book.epub", makeEpub(parts)));
    const request = { operation: "epub-to-html", fileId: files[0]?.id };
    await server.call("POST", "job", request);
    const { files: after, job } = await server.finishJob();
    const output = after.find(({ origin }) => origin === "output");
    const response = await server.call("GET", `files/${output?.id ?? ""}`);
    return { job, output, html: await response.text() };
  };
  test("become one page with their details and pictures", async () => {
    const { job, output, html } = await convert({});
    expect(job?.message).toBe(
      "Created Book.html with title “Life & Times” and author “A. Writer”.",
    );
    expect(output).toMatchObject({ name: "Book.html", kind: "html" });
    expect(html).toContain('<html lang="fr">');
    expect(html).toContain("<title>Life &amp; Times</title>");
    expect(html).toMatch(/Première[^]*href="#two"[^]*id="two"/);
    expect(html).toContain('src="data:image/png;base64,cG5n"');
  });
  test("say why when they are copy-protected or damaged", async () => {
    const encryption =
      '<encryption><CipherReference URI="OEBPS/one.xhtml"/></encryption>';
    const { job } = await convert({ "META-INF/encryption.xml": encryption });
    expect(job?.status).toBe("failed");
    expect(job?.message).toContain("copy-protected");
    await server.call("POST", "cleanup", {});
    const empty = await convert({ "OEBPS/book.opf": "<package/>" });
    expect(empty.job?.message).toContain("may be damaged");
  });
});

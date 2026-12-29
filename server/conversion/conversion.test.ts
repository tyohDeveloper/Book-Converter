import { describe, expect, test } from "vitest";
import { cleanFileName } from "./file-name/clean-file-name.ts";
import { detectFileKind } from "./file-name/detect-file-kind.ts";
import { nameOutput } from "./file-name/name-output.ts";
import { planPdfProgram } from "./pdf/plan-pdf-program.ts";
import { planProgram } from "./plan-program.ts";

describe("file names", () => {
  test.each([
    ["../../etc/passwd", "passwd"],
    ["C:\\books\\one.pdf", "one.pdf"],
    ["a\u0000b\n.pdf", "ab.pdf"],
    ["  ", "untitled"],
    ["Книга 1.pdf", "Книга 1.pdf"],
  ])("cleans %j", (name, expected) => {
    expect(cleanFileName(name)).toBe(expected);
  });
  test("names outputs", () => {
    const fileId = "f";
    const combine = {
      operation: "combine",
      fileIds: [],
      name: "Book",
    } as const;
    expect(nameOutput({ operation: "compress", fileId }, "One.PDF")).toBe(
      "One-compressed.pdf",
    );
    expect(nameOutput({ operation: "pdf-to-html", fileId }, "One.pdf")).toBe(
      "One.html",
    );
    expect(nameOutput(combine, "")).toBe("Book.pdf");
    expect(nameOutput({ ...combine, name: "Book.pdf" }, "")).toBe("Book.pdf");
  });
  test("needs the extension and the content to agree", () => {
    expect(detectFileKind("a.PDF", "%PDF-1.7")).toBe("pdf");
    expect(detectFileKind("a.pdf", "<html>")).toBeNull();
    expect(detectFileKind("a.epub", "PK\u0003\u0004")).toBe("epub");
    expect(detectFileKind("a.htm", "")).toBe("html");
    expect(detectFileKind("a.exe", "MZ")).toBeNull();
  });
});

test("plans keep the input order and write only the output path", () => {
  const combine = planPdfProgram("combine", ["/b", "/a"], "/out");
  expect(combine.args).toEqual([
    "--empty",
    "--pages",
    "--file=/b",
    "--range=1-z",
    "--file=/a",
    "--range=1-z",
    "--",
    "/out",
  ]);
  const compress = planPdfProgram("compress", ["/a"], "/out");
  expect(compress.args).toContain("-dSAFER");
  expect(compress.args.slice(-2)).toEqual(["-sOutputFile=/out", "/a"]);
});

test("pandoc runs in its sandbox, with a memory limit", () => {
  const { program, args } = planProgram("docx-to-html", ["/a.docx"], "/o.html");
  expect(program).toBe("pandoc");
  expect(args.slice(0, 4)).toEqual(["+RTS", "-M2G", "-RTS", "--sandbox"]);
  expect(args.slice(-2)).toEqual(["--output=/o.html", "/a.docx"]);
});

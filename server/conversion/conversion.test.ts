import { describe, expect, test } from "vitest";
import { cleanFileName } from "./file-name/clean-file-name.ts";
import { detectFileKind } from "./file-name/detect-file-kind.ts";
import { nameOutput } from "./file-name/name-output.ts";
import { describeShrinking } from "./pdf/describe-shrinking.ts";
import { isWorthRedrawing } from "./pdf/is-worth-redrawing.ts";
import { planPdfProgram } from "./pdf/plan-pdf-program.ts";
import { planPrograms } from "./plan-programs.ts";

const fileId = "f";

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
  const [repack, redraw] = planPrograms(
    { operation: "compress", fileId },
    ["/a"],
    "/out",
  );
  expect(repack?.args.slice(-2)).toEqual(["/a", "/out.repacked.pdf"]);
  expect(redraw?.args).toContain("-dSAFER");
  expect(redraw?.args.slice(-2)).toEqual(["-sOutputFile=/out", "/a"]);
});

test("pictures lose quality only when that saves a tenth more", () => {
  expect(isWorthRedrawing(90, 100)).toBe(true);
  expect(isWorthRedrawing(91, 100)).toBe(false);
  expect(describeShrinking("a.pdf", 1000, 391)).toContain("60% smaller");
  expect(describeShrinking("a.pdf", 1000, 999)).toContain("less than 1%");
});

test("a Word file is prepared, then read in pandoc's sandbox", () => {
  const [prepare, read] = planPrograms(
    { operation: "docx-to-html", fileId },
    ["/a"],
    "/o.html",
  );
  expect(prepare?.program).toBe("prepare-docx");
  expect(prepare?.args).toEqual(["/a", "/o.html.docx"]);
  expect(read?.program).toBe("pandoc");
  expect(read?.args.slice(0, 4)).toEqual(["+RTS", "-M2G", "-RTS", "--sandbox"]);
  expect(read?.args.slice(-2)).toEqual(["--output=/o.html", "/o.html.docx"]);
});

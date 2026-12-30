import type { FileView } from "../../../shared/session-view-schema.ts";

type Group = Readonly<{ label: string; ids: readonly string[] }>;

const labels: Readonly<Record<FileView["kind"], string>> = {
  pdf: "PDF",
  docx: "Word",
  epub: "EPUB",
  html: "HTML",
  xhtml: "HTML",
  css: "CSS",
  jpeg: "picture",
  png: "picture",
};

/** The files of each kind, for kinds with more than one file. */
export function groupFiles(files: readonly FileView[]): readonly Group[] {
  return Object.values(labels)
    .filter((label, index, all) => all.indexOf(label) === index)
    .map((label) => ({
      label,
      ids: files
        .filter(({ kind }) => labels[kind] === label)
        .map(({ id }) => id),
    }))
    .filter(({ ids }) => ids.length > 1);
}

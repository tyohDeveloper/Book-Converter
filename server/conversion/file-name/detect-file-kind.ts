import fileKinds from "../../../data/file-kinds.json" with { type: "json" };
import {
  fileKindSchema,
  type FileKind,
} from "../../../shared/file-kind-schema.ts";

/** Finds a file's kind; the content must agree with the extension. */
export function detectFileKind(name: string, head: string): FileKind | null {
  const lowerName = name.toLowerCase();
  const entry = fileKinds.kinds.find(({ extensions }) =>
    extensions.some((extension) => lowerName.endsWith(extension)),
  );
  if (!entry) return null;
  if (entry.signature !== null && !head.includes(entry.signature)) return null;
  return fileKindSchema.parse(entry.kind);
}

const maxLength = 200;

/** Keeps the last path segment, without control characters. */
export function cleanFileName(name: string): string {
  const segment = name.split(/[\\/]/).at(-1) ?? "";
  const visible = segment.replace(/\p{Cc}/gu, "").trim();
  return visible.slice(0, maxLength) || "untitled";
}

/** Uses the encoding the page names, or else UTF-8 if it is valid UTF-8. */
export function decodePage(content: Buffer): string {
  const head = content.toString("latin1", 0, 2048);
  const named = /(?:charset|encoding)\s*=\s*["']?([\w-]+)/i.exec(head)?.[1];
  try {
    return new TextDecoder(named ?? "utf-8", { fatal: !named }).decode(content);
  } catch {
    return new TextDecoder("windows-1252").decode(content);
  }
}

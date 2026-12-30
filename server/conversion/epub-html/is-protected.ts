import { resolveAddress } from "./resolve-address.ts";

/** Whether a book's text is encrypted. Fonts alone often are, in open books. */
export function isProtected(
  encryption: string,
  spine: readonly string[],
): boolean {
  return [...encryption.matchAll(/CipherReference\s[^>]*?URI="([^"]*)"/g)]
    .map(([, address = ""]) => resolveAddress(address, "")?.path ?? "")
    .some((path) => spine.includes(path));
}

/**
 * Finds the compounds a book prints with their hyphen inside a line, such as
 * "good-humoured", so that one divided at its hyphen can keep it.
 */
export function findCompounds(texts: readonly string[]): ReadonlySet<string> {
  const words = texts.flatMap((text) => text.match(/\p{L}+-\p{L}+/gu) ?? []);
  // eslint-disable-next-line no-restricted-syntax -- pure: a new set, returned read-only
  return new Set(words.map((word) => word.toLowerCase()));
}

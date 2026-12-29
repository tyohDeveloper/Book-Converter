import type { Token } from "parse5";
import { isSafeLink } from "../is-safe-link.ts";

const addresses = [
  "src",
  "href",
  "xlink:href",
  "data",
  "poster",
  "background",
  "cite",
  "longdesc",
];
const pictures = /^data:image\/(?:png|jpeg|gif|webp|svg\+xml)[;,]/i;

function isKept(tag: string, { name, value }: Token.Attribute): boolean {
  if (/^on|^srcset$/i.test(name)) return false;
  if (name === "style") return !/url\s*\(|@import/i.test(value);
  if (!addresses.includes(name)) return true;
  if (tag === "a")
    return (
      isSafeLink(value) && (value.trim().startsWith("#") || URL.canParse(value))
    );
  return value.startsWith("#") || pictures.test(value);
}

/**
 * Removes what could run a script or load something from outside. EPUB does not
 * allow the first, and pandoc would fetch the second from disk or the network.
 */
export function cleanAttributes(
  tag: string,
  attributes: readonly Token.Attribute[],
): Token.Attribute[] {
  // A prefix, as in xlink:href, is kept apart from the name.
  const kept = attributes.filter(({ prefix, ...attribute }) =>
    isKept(tag, {
      ...attribute,
      name: prefix ? `${prefix}:${attribute.name}` : attribute.name,
    }),
  );
  const hasId = kept.some(({ name }) => name === "id");
  if (tag !== "a" || hasId) return kept;
  // Old pages mark a link's target with a name.
  return kept.map((attribute) =>
    attribute.name === "name" ? { ...attribute, name: "id" } : attribute,
  );
}

import type { Token } from "parse5";
import { resolveAddress } from "./resolve-address.ts";

/** Where an element comes from, and what its addresses become. */
export type Source = Readonly<{
  path: string;
  /** Identifiers in the finished page, by path and fragment. */
  targets: Readonly<Record<string, string>>;
  /** Addresses that hold the picture itself, by path. */
  pictures: Readonly<Record<string, string>>;
}>;

const references = ["for", "headers", "aria-labelledby", "aria-describedby"];

function moveLink(address: string, { path, targets }: Source): string {
  const place = resolveAddress(address, path);
  if (!place) return address;
  const target =
    targets[`${place.path}#${place.fragment}`] ?? targets[`${place.path}#`];
  return target === undefined ? "" : `#${target}`;
}

function moveAddress(tag: string, address: string, source: Source): string {
  if (tag === "a" || address.trim().startsWith("#"))
    return moveLink(address, source);
  const place = resolveAddress(address, source.path);
  return place ? (source.pictures[place.path] ?? "") : address;
}

function moveValue(
  tag: string,
  { name, value }: Token.Attribute,
  source: Source,
): string {
  const rename = (id: string) => source.targets[`${source.path}#${id}`] ?? id;
  if (name === "href" || name === "src") return moveAddress(tag, value, source);
  if (name === "id" || (name === "name" && tag === "a")) return rename(value);
  return references.includes(name)
    ? value.trim().split(/\s+/).map(rename).join(" ")
    : value;
}

/** Makes an element's attributes right for one page that holds the book. */
export function moveAttributes(
  tag: string,
  attributes: readonly Token.Attribute[],
  source: Source,
): Token.Attribute[] {
  // Names with a colon, as in epub:type, are not HTML. The reader of the page
  // has already set the ones of drawings, as in xlink:href, apart.
  const hasLanguage = attributes.some(({ name }) => name === "lang");
  return attributes
    .map((attribute) =>
      attribute.name === "xml:lang" && !hasLanguage
        ? { ...attribute, name: "lang" }
        : attribute,
    )
    .filter(({ name }) => !/:|^xmlns$/.test(name))
    .map((attribute) => ({
      ...attribute,
      value: moveValue(tag, attribute, source),
    }))
    .filter(({ name, value }) => name !== "href" || value !== "");
}

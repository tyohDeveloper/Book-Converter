import type { z } from "zod";
import type { wordPropertiesSchema } from "./word-properties-schema.ts";

const entities: Readonly<Record<string, string>> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};
const decode = (xml: string) =>
  xml.replace(/&(?:#x([\da-f]{1,6})|#(\d{1,7})|(\w+));/gi, (...match) => {
    const [whole, hex, decimal, name] = match as (string | undefined)[];
    if (name !== undefined) return entities[name] ?? whole ?? "";
    const code = hex === undefined ? Number(decimal) : parseInt(hex, 16);
    return code <= 0x10ffff ? String.fromCodePoint(code) : "";
  });

const readValue = (found: RegExpExecArray | null) =>
  decode(found?.[1] ?? "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Reads the title, author and language from a Word file's properties. Word
 * seldom fills in the language there, but its default style names one.
 */
export function readProperties(
  core: string,
  styles: string,
): z.infer<typeof wordPropertiesSchema> {
  const defaults = /<w:docDefaults>[^]*?<\/w:docDefaults>/.exec(styles)?.[0];
  const style = /<w:lang\s[^>]*?w:val="([^"]*)"/.exec(defaults ?? "")?.[1];
  return {
    title: readValue(/<dc:title(?:\s[^>]*)?>([^<]*)</.exec(core)),
    author: readValue(/<dc:creator(?:\s[^>]*)?>([^<]*)</.exec(core)),
    language:
      readValue(/<dc:language(?:\s[^>]*)?>([^<]*)</.exec(core)) ||
      (style ?? ""),
  };
}

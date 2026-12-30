import type { ChildNode, Root } from "postcss";
import type { Emphasis } from "./emphasis.ts";

/** What a style sets, and whether it overrules others. */
type Setting = Readonly<{ emphasis: Partial<Emphasis>; isImportant: boolean }>;

const patterns = [
  ["italic", "font-style", /\b(?:italic|oblique)\b/],
  ["bold", "font-weight", /\b(?:bold|bolder|[6-9]\d\d)\b/],
  ["smallCaps", "font-variant", /\bsmall-caps\b/],
] as const;
const off = /\b(?:normal|none|lighter|[1-5]\d\d)\b/;

function readValue(property: string, text: string): Partial<Emphasis> {
  if (/^(?:inherit|initial|unset|revert)$/.test(text)) return {};
  const found = patterns.flatMap(([name, own, on]) => {
    const isOn = on.test(text);
    // The short form sets everything that it does not mention to normal.
    const isSet =
      property === "font" ||
      (property.replace(/-caps$/, "") === own && (isOn || off.test(text)));
    return isSet ? [[name, isOn] as const] : [];
  });
  return Object.fromEntries(found);
}

/** Reads the properties of a style that make text stand out, in their order. */
export function readDeclarations(
  nodes: readonly (ChildNode | Root)[],
): readonly Setting[] {
  return nodes
    .flatMap((node) => {
      if (node.type !== "decl") return [];
      const { prop, value, important } = node;
      const emphasis = readValue(prop.toLowerCase(), value.toLowerCase());
      return [{ emphasis, isImportant: Boolean(important) }];
    })
    .filter(({ emphasis }) => Object.keys(emphasis).length > 0);
}

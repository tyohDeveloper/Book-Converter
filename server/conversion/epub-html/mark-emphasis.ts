import type { DefaultTreeAdapterTypes as Tree } from "parse5";
import { listElements } from "../html-epub/list-elements.ts";
import type { Emphasis } from "./emphasis.ts";
import { enterElement, type Place } from "./enter-element.ts";
import { readAttribute } from "./read-attribute.ts";
import type { EmphasisRule } from "./read-rules.ts";
import { wrapEmphasis } from "./wrap-emphasis.ts";

const inline =
  /^(?:a|abbr|b|bdi|bdo|big|br|cite|code|del|dfn|em|font|i|img|ins|kbd|mark|q|r[bpt]|rtc|ruby|s|samp|small|span|strike|strong|su[bp]|svg|math|time|tt|u|var|wbr)$/;
const undo = [
  ["italic", "font-style: normal"],
  ["bold", "font-weight: normal"],
  ["smallCaps", "font-variant: normal"],
] as const;

/** HTML has no element for plain text in italics, so a style says it. */
function undoEmphasis(
  element: Tree.Element,
  { wanted, shown }: Place,
): Tree.Element {
  const added = undo
    .filter(([name]) => shown[name] && !wanted[name])
    .map(([, rule]) => rule);
  if (added.length === 0) return element;
  const others = element.attrs.filter(({ name }) => name !== "style");
  const own = readAttribute(element, "style").replace(/;?$/, ";");
  const value = [...(own === ";" ? [] : [own]), added.join("; ")].join(" ");
  return { ...element, attrs: [...others, { name: "style", value }] };
}

const holdsText = ({ childNodes }: Tree.Element) =>
  listElements(childNodes).every(({ tagName }) => inline.test(tagName));

/** What a style undoes at an element is not shown any deeper. */
const keepBoth = (one: Emphasis, other: Emphasis): Emphasis => ({
  italic: one.italic && other.italic,
  bold: one.bold && other.bold,
  smallCaps: one.smallCaps && other.smallCaps,
});

/**
 * Turns the italics, bold and small capitals that come from a book's styles into
 * elements, because the styles themselves are not kept.
 */
export function markEmphasis(
  nodes: readonly Tree.ChildNode[],
  place: Place,
  rules: readonly EmphasisRule[],
): Tree.ChildNode[] {
  return nodes.flatMap((node) => {
    if (!("tagName" in node))
      return wrapEmphasis([node], place.wanted, place.shown);
    if (/^(?:svg|math|script|style)$/.test(node.tagName)) return [node];
    const inside = enterElement(node, place, rules);
    const { wanted, shown } = inside;
    const isText = holdsText(node);
    const given = isText ? wanted : keepBoth(wanted, shown);
    const next = { ...inside, shown: given };
    const children = markEmphasis(node.childNodes, next, rules);
    const childNodes = isText
      ? wrapEmphasis(children, wanted, shown)
      : children;
    return [undoEmphasis({ ...node, childNodes }, inside)];
  });
}

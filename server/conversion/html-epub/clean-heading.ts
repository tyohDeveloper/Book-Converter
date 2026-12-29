import type { DefaultTreeAdapterTypes as Tree } from "parse5";
import { readText } from "./read-text.ts";

const isMark = (node: Tree.ChildNode): node is Tree.Element =>
  "tagName" in node &&
  node.tagName !== "img" &&
  node.childNodes.length === 0 &&
  node.attrs.some(({ name }) => name === "id");

/**
 * Makes a heading fit for the table of contents. One without text becomes a
 * plain block. An empty link target inside one is not allowed there, so the
 * heading takes over its identifier.
 */
export function cleanHeading(heading: Tree.Element): Tree.Element {
  if (readText(heading.childNodes).trim() === "")
    return { ...heading, tagName: "div", nodeName: "div" };
  const childNodes = heading.childNodes.filter((node) => !isMark(node));
  const id = [heading, ...heading.childNodes.filter(isMark)]
    .flatMap(({ attrs }) => attrs)
    .find(({ name }) => name === "id");
  const others = heading.attrs.filter(({ name }) => name !== "id");
  return { ...heading, attrs: id ? [...others, id] : others, childNodes };
}

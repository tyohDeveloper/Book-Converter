import type { DefaultTreeAdapterTypes as Tree } from "parse5";
import { listElements } from "./list-elements.ts";

const groups = /^(?:section|article|div|header|hgroup|body)$/;
const isHeading = (node: Tree.ChildNode) =>
  "tagName" in node && /^h[1-6]$/.test(node.tagName);
const holdsHeading = (node: Tree.ChildNode): node is Tree.Element =>
  "tagName" in node &&
  groups.test(node.tagName) &&
  listElements(node.childNodes).some(isHeading);

const readId = (element: Tree.Element) =>
  element.attrs.find(({ name }) => name === "id");

/**
 * Gives the group's identifier to its first heading, so that a link to it leads
 * into the right file. If the heading has one, a mark after it takes it.
 */
function markPlace(group: Tree.Element, content: Tree.ChildNode[]) {
  const id = readId(group);
  if (!id) return content;
  const names = { nodeName: "div", tagName: "div" };
  const mark = { ...group, ...names, attrs: [id], childNodes: [] };
  const index = content.findIndex(isHeading);
  const heading = content[index];
  if (!heading || !("tagName" in heading)) return [mark, ...content];
  const marked = readId(heading)
    ? [heading, mark]
    : [{ ...heading, attrs: [...heading.attrs, id] }];
  return content.toSpliced(index, 1, ...marked);
}

function passLanguage(group: Tree.Element, nodes: readonly Tree.ChildNode[]) {
  const language = group.attrs.find(({ name }) => name === "lang");
  return nodes.map((node) => {
    if (!language || !("tagName" in node)) return node;
    const hasOwn = node.attrs.some(({ name }) => name === "lang");
    return hasOwn ? node : { ...node, attrs: [...node.attrs, language] };
  });
}

/**
 * Takes chapters out of the sections around them. Pandoc starts a file only at
 * a heading that nothing else is around, and a book in one file opens slowly.
 */
export function flattenChapters(
  nodes: readonly Tree.ChildNode[],
): Tree.ChildNode[] {
  return nodes.flatMap((node) => {
    if (!holdsHeading(node)) return [node];
    const inside = passLanguage(node, node.childNodes);
    return markPlace(node, flattenChapters(inside));
  });
}

import type { DefaultTreeAdapterTypes as Tree } from "parse5";
import { listElements } from "./list-elements.ts";

/** Pandoc keeps the identifiers of these. It drops all others. */
const kept =
  /^(?:h[1-6]|section|div|header|span|a|img|code|pre|li|table|tr|td|th|figure)$/;
/** These can stand in a block; anything else can have a mark inside it. */
const blocks =
  /^(?:ul|ol|dl|blockquote|aside|nav|footer|article|main|hr|address|details|hgroup|math|svg)$/;

function keepTarget(element: Tree.Element): Tree.Element {
  const id = element.attrs.filter(({ name }) => name === "id");
  const attrs = element.attrs.filter(({ name }) => name !== "id");
  const isBlock = blocks.test(element.tagName);
  const name = isBlock ? "div" : "span";
  const mark = { ...element, nodeName: name, tagName: name, attrs: id };
  const bare = { ...element, attrs };
  return isBlock
    ? { ...mark, childNodes: [bare] }
    : {
        ...bare,
        childNodes: [{ ...mark, childNodes: [] }, ...element.childNodes],
      };
}

function keepIn(
  nodes: readonly Tree.ChildNode[],
  targets: readonly string[],
): Tree.ChildNode[] {
  return nodes.map((node) => {
    if (!("tagName" in node)) return node;
    const childNodes = keepIn(node.childNodes, targets);
    const element = { ...node, childNodes };
    const id = node.attrs.find(({ name }) => name === "id")?.value ?? "";
    const isLost = targets.includes(`#${id}`) && !kept.test(node.tagName);
    return isLost ? keepTarget(element) : element;
  });
}

/** Moves the identifiers that links use to elements on which pandoc keeps them. */
export function keepTargets(
  nodes: readonly Tree.ChildNode[],
): Tree.ChildNode[] {
  const targets = listElements(nodes).flatMap(({ attrs }) =>
    attrs
      .filter(({ name }) => name === "href")
      .map(({ value }) => value.trim()),
  );
  return keepIn(nodes, targets);
}

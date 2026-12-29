import type { DefaultTreeAdapterTypes as Tree } from "parse5";
import { listElements } from "./list-elements.ts";

function removeFrom(
  nodes: readonly Tree.ChildNode[],
  targets: readonly string[],
): Tree.ChildNode[] {
  return nodes.map((node) => {
    if (!("tagName" in node)) return node;
    const attrs = node.attrs.filter(
      ({ name, value }) =>
        node.tagName !== "a" ||
        name !== "href" ||
        !value.trim().startsWith("#") ||
        targets.includes(value.trim()),
    );
    return { ...node, attrs, childNodes: removeFrom(node.childNodes, targets) };
  });
}

/** Turns links to places that the page does not have into plain text. */
export function removeDeadLinks(
  nodes: readonly Tree.ChildNode[],
): Tree.ChildNode[] {
  const targets = listElements(nodes)
    .flatMap(({ attrs }) => attrs.filter(({ name }) => name === "id"))
    .map(({ value }) => `#${value}`);
  return removeFrom(nodes, targets);
}

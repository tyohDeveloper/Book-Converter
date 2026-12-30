import type { DefaultTreeAdapterTypes as Tree } from "parse5";

/** Every element in some nodes, in the order of the page. */
export function listElements(
  nodes: readonly Tree.ChildNode[],
): readonly Tree.Element[] {
  return nodes.flatMap((node) =>
    "tagName" in node ? [node, ...listElements(node.childNodes)] : [],
  );
}

import type { DefaultTreeAdapterTypes as Tree } from "parse5";

/** The text of some nodes and everything in them. */
export function readText(nodes: readonly Tree.ChildNode[]): string {
  return nodes
    .map((node) => {
      if ("value" in node) return node.value;
      return "childNodes" in node ? readText(node.childNodes) : "";
    })
    .join("");
}

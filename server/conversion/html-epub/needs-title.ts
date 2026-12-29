import type { DefaultTreeAdapterTypes as Tree } from "parse5";

/** Whether a page starts with something other than its main heading. */
export function needsTitle(nodes: readonly Tree.ChildNode[]): boolean {
  const first = nodes.find(
    (node) => !("value" in node) || node.value.trim() !== "",
  );
  return first === undefined || !("tagName" in first) || first.tagName !== "h1";
}

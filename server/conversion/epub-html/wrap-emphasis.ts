import { html, type DefaultTreeAdapterTypes as Tree } from "parse5";
import { readText } from "../html-epub/read-text.ts";
import type { Emphasis } from "./emphasis.ts";

const elements = [
  ["smallCaps", "span", [{ name: "class", value: "smallcaps" }]],
  ["bold", "b", []],
  ["italic", "i", []],
] as const;

/** Puts nodes in the elements that make their text stand out as wanted. */
export function wrapEmphasis(
  nodes: Tree.ChildNode[],
  wanted: Emphasis,
  shown: Emphasis,
): Tree.ChildNode[] {
  if (readText(nodes).trim() === "") return nodes;
  return elements
    .filter(([name]) => wanted[name] && !shown[name])
    .reduce<Tree.ChildNode[]>(
      (childNodes, [, tag, attrs]) => [
        {
          nodeName: tag,
          tagName: tag,
          attrs: [...attrs],
          namespaceURI: html.NS.HTML,
          childNodes,
          parentNode: null,
        },
      ],
      nodes,
    );
}

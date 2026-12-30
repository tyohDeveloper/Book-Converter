import { html, type DefaultTreeAdapterTypes as Tree } from "parse5";
import { listElements } from "../html-epub/list-elements.ts";
import { readText } from "../html-epub/read-text.ts";
import { moveAttributes, type Source } from "./move-attributes.ts";
import { readAttribute } from "./read-attribute.ts";

/**
 * Covers are often a drawing that holds one picture and nothing else. As a
 * plain picture it also survives the way back to EPUB.
 */
function simplifyDrawing(drawing: Tree.Element): Tree.Element {
  const inside = listElements(drawing.childNodes).filter(
    ({ tagName }) => !/^(?:g|title|desc)$/.test(tagName),
  );
  const [picture] = inside;
  if (inside.length !== 1 || picture?.tagName !== "image") return drawing;
  const attrs = Object.entries({
    src: readAttribute(picture, "xlink:href") || readAttribute(picture, "href"),
    alt: readAttribute(drawing, "aria-label") || readText([drawing]).trim(),
  }).map(([name, value]) => ({ name, value }));
  const names = { nodeName: "img", tagName: "img" };
  return { ...picture, ...names, namespaceURI: html.NS.HTML, attrs };
}

/** Points the links and pictures of some nodes to places in the one page. */
export function moveNodes(
  nodes: readonly Tree.ChildNode[],
  source: Source,
): Tree.ChildNode[] {
  return nodes.map((node) => {
    if (!("tagName" in node)) return node;
    const element = node.tagName === "svg" ? simplifyDrawing(node) : node;
    return {
      ...element,
      attrs: moveAttributes(element.tagName, element.attrs, source),
      childNodes: moveNodes(element.childNodes, source),
    };
  });
}

import type { DefaultTreeAdapterTypes as Tree } from "parse5";
import { cleanAttributes } from "./clean-attributes.ts";
import { cleanHeading } from "./clean-heading.ts";

const dropped = [
  "script",
  "style",
  "link",
  "meta",
  "base",
  "title",
  "template",
  "noscript",
  "iframe",
  "frame",
  "object",
  "embed",
  "applet",
  "audio",
  "video",
  "source",
  "track",
  "input",
  "button",
  "select",
  "textarea",
];

const find = (element: Tree.Element, name: string) =>
  element.attrs.find((attribute) => attribute.name === name)?.value ?? "";

/** A picture that is not in the file leaves its description behind. */
function describePicture(element: Tree.Element): Tree.ChildNode[] {
  const value = find(element, "alt").trim();
  const text = { nodeName: "#text", value, parentNode: null } as const;
  return value === "" ? [] : [text];
}

function cleanElement(element: Tree.Element): Tree.ChildNode[] {
  const { tagName } = element;
  if (dropped.includes(tagName)) return [];
  // Pandoc reads nothing outside a main element, so its content stands alone.
  if (tagName === "main") return cleanNodes(element.childNodes);
  const attrs = cleanAttributes(tagName, element.attrs);
  const cleaned = { ...element, attrs };
  if (tagName === "img" && find(cleaned, "src") === "")
    return describePicture(element);
  const childNodes = cleanNodes(element.childNodes);
  const whole = { ...cleaned, childNodes };
  return /^h[1-6]$/.test(tagName) ? cleanHeading(whole) : [whole];
}

/** Keeps the text and pictures of a page, and nothing that acts or loads. */
export function cleanNodes(nodes: readonly Tree.ChildNode[]): Tree.ChildNode[] {
  return nodes.flatMap((node) => {
    if ("tagName" in node) return cleanElement(node);
    return node.nodeName === "#text" ? [node] : [];
  });
}

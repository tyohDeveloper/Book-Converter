import type { DefaultTreeAdapterTypes as Tree } from "parse5";
import { listElements } from "./list-elements.ts";
import { readText } from "./read-text.ts";

const isMark = (node: Tree.ChildNode): node is Tree.Element =>
  "tagName" in node &&
  !/^(?:br|wbr|math)$/.test(node.tagName) &&
  readText(node.childNodes) === "" &&
  listElements([node]).every(({ tagName }) => !/^(?:img|svg)$/.test(tagName));

const readId = ({ attrs }: Tree.Element) =>
  attrs.find(({ name }) => name === "id");

/**
 * Makes a heading fit for the table of contents. One without text becomes a
 * plain block. An empty link target inside one is not allowed there, so the
 * heading takes over its identifier. If it has one already, the target goes
 * after it, in a block of its own.
 */
export function cleanHeading(heading: Tree.Element): Tree.Element[] {
  if (readText(heading.childNodes).trim() === "")
    return [{ ...heading, tagName: "div", nodeName: "div" }];
  const childNodes = heading.childNodes.filter((node) => !isMark(node));
  const [id, ...targets] = [
    heading,
    ...listElements(heading.childNodes.filter(isMark)),
  ]
    .map(readId)
    .filter((attribute) => attribute !== undefined);
  const others = heading.attrs.filter(({ name }) => name !== "id");
  const whole = { ...heading, attrs: id ? [...others, id] : others };
  const block = { ...heading, tagName: "div", nodeName: "div", childNodes: [] };
  return [
    { ...whole, childNodes },
    ...targets.map((target) => ({ ...block, attrs: [target] })),
  ];
}

import type { DefaultTreeAdapterTypes as Tree } from "parse5";
import { readAttribute } from "./read-attribute.ts";
import type { Compound } from "./read-selector.ts";

function matchesOne(
  element: Tree.Element | undefined,
  { tag, classes, id }: Compound,
): boolean {
  if (!element) return false;
  const own = readAttribute(element, "class").split(/\s+/);
  return (
    (tag === "" || tag.toLowerCase() === element.tagName) &&
    (id === "" || id === readAttribute(element, "id")) &&
    classes.every((name) => own.includes(name))
  );
}

/** Whether a selector means the last of some elements, each inside the one before. */
export function matchesPath(
  elements: readonly Tree.Element[],
  path: readonly Compound[],
): boolean {
  const last = path.at(-1);
  if (!last || !matchesOne(elements.at(-1), last)) return false;
  const outer = path.slice(0, -1);
  const around = elements.slice(0, -1);
  if (outer.length === 0) return true;
  if (outer.at(-1)?.isParent) return matchesPath(around, outer);
  return around.some((_element, index) =>
    matchesPath(around.slice(0, index + 1), outer),
  );
}

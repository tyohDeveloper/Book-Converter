import { AttributeAction, parse, SelectorType, type Selector } from "css-what";

/** One element in a selector, such as p.note. */
export type Compound = Readonly<{
  tag: string;
  classes: readonly string[];
  id: string;
  /** Whether it is right around the next one, not only somewhere. */
  isParent: boolean;
}>;

const start: Compound = { tag: "", classes: [], id: "", isParent: false };

function extend(last: Compound, part: Selector): Compound | null {
  if (part.type === SelectorType.Universal) return last;
  if (part.type === SelectorType.Tag) return { ...last, tag: part.name };
  if (part.type !== SelectorType.Attribute) return null;
  if (part.name === "class" && part.action === AttributeAction.Element)
    return { ...last, classes: [...last.classes, part.value] };
  const isId = part.name === "id" && part.action === AttributeAction.Equals;
  return isId ? { ...last, id: part.value } : null;
}

function readPath(parts: readonly Selector[]): readonly Compound[] | null {
  let path: readonly Compound[] = [];
  let last = start;
  for (const part of parts) {
    if (
      part.type === SelectorType.Child ||
      part.type === SelectorType.Descendant
    ) {
      path = [...path, { ...last, isParent: part.type === SelectorType.Child }];
      last = start;
    } else {
      const next = extend(last, part);
      if (!next) return null;
      last = next;
    }
  }
  return [...path, last];
}

/**
 * Reads the selectors of a rule. Those that depend on more than names, classes,
 * identifiers and nesting are left out.
 */
export function readSelector(
  selector: string,
): readonly (readonly Compound[])[] {
  try {
    return parse(selector)
      .map(readPath)
      .filter((path) => path !== null);
  } catch {
    // A browser ignores a rule whose selector is not correct.
    return [];
  }
}

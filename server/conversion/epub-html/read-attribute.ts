import type { DefaultTreeAdapterTypes as Tree } from "parse5";

/** An element's attribute by its full name, or nothing. */
export function readAttribute(element: Tree.Element, wanted: string): string {
  const found = element.attrs.find(
    ({ name, prefix }) => (prefix ? `${prefix}:${name}` : name) === wanted,
  );
  return found?.value.trim() ?? "";
}

import type { DefaultTreeAdapterTypes as Tree } from "parse5";
import { listElements } from "../html-epub/list-elements.ts";
import { readAttribute } from "./read-attribute.ts";
import type { Chapter } from "./read-chapter.ts";

/** Old pages mark a link's target with a name. */
const readId = (element: Tree.Element) =>
  readAttribute(element, "id") ||
  (element.tagName === "a" ? readAttribute(element, "name") : "");

/**
 * Gives every link target in the book an identifier of its own, by path and
 * fragment. Files of one book often use the same ones; the others stay as is.
 */
export function nameTargets(
  chapters: readonly Chapter[],
): Readonly<Record<string, string>> {
  const found = chapters.map(({ path, sectionId, bodyId, nodes }) => ({
    path,
    sectionId,
    bodyId,
    ids: [...listElements(nodes).map(readId).filter(Boolean)],
  }));
  const all = found.flatMap(({ sectionId, ids }) => [sectionId, ...ids]);
  const counts = Object.groupBy(all, (id) => id);
  const targets = found.flatMap(({ path, sectionId, bodyId, ids }) => [
    ...ids.map((id) => {
      const isShared = (counts[id]?.length ?? 0) > 1;
      return [`${path}#${id}`, isShared ? `${sectionId}-${id}` : id] as const;
    }),
    [`${path}#`, sectionId] as const,
    [`${path}#${bodyId}`, sectionId] as const,
  ]);
  return Object.fromEntries(targets);
}

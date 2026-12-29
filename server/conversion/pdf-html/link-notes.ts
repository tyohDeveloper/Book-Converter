import { findMarkers } from "./find-markers.ts";
import { findNotes } from "./find-notes.ts";
import { matchNotes } from "./match-notes.ts";
import type { PdfPage } from "./pdf-document-schema.ts";

const key = (...place: readonly number[]) => place.join(":");

type Links = Readonly<Record<string, string>>;

function nameLinks(pages: readonly PdfPage[]): Links {
  const matches = matchNotes(findMarkers(pages), findNotes(pages));
  const entries = matches.flatMap(({ marker, note }, index) => {
    const link = String(index + 1);
    return [
      [key(marker.page, marker.block, marker.offset), link],
      [key(note.page, note.block), link],
    ];
  });
  return Object.fromEntries(entries) as Links;
}

/** Gives each note and its marker the same link name. */
export function linkNotes(pages: readonly PdfPage[]): readonly PdfPage[] {
  const links = nameLinks(pages);
  const link = <T extends object>(item: T, name: string) => {
    const found = links[name];
    return found === undefined ? item : { ...item, link: found };
  };
  return pages.map(({ blocks }, page) => ({
    blocks: blocks.map((block, index) => {
      const footnoteRefs = block.footnoteRefs.map((marker) =>
        link(marker, key(page, index, marker.offset)),
      );
      return link({ ...block, footnoteRefs }, key(page, index));
    }),
  }));
}

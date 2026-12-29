import { findTables, type Table } from "./find-tables.ts";
import { splitXml } from "./split-xml.ts";

type Addition = Readonly<{ index: number; xml: string }>;

const cell = "<w:tc><w:tcPr/><w:p/></w:tc>";
const column = '<w:gridCol w:w="1000"/>';

function planAdditions(table: Table): readonly Addition[] {
  const { rows, columns, gridEnd, firstRow } = table;
  const widest = rows.reduce((most, { width }) => Math.max(most, width), 0);
  const missing = column.repeat(Math.max(0, widest - columns));
  const grid =
    gridEnd === undefined
      ? { index: firstRow ?? -1, xml: `<w:tblGrid>${missing}</w:tblGrid>` }
      : { index: gridEnd, xml: missing };
  const cells = rows.flatMap(({ start, end, before, width }) => [
    { index: start, xml: cell.repeat(before) },
    { index: end, xml: cell.repeat(widest - width) },
  ]);
  return [grid, ...cells];
}

/**
 * Gives every row of a table the same number of columns, with empty cells where
 * Word leaves a gap. Pandoc drops the cells of a row that is longer than the
 * first one, and those beyond the columns the table declares.
 */
export function evenRows(xml: string): string {
  const parts = splitXml(xml.replace(/<w:tblGrid\s*\/>/g, ""));
  const additions = findTables(parts).flatMap(planAdditions);
  const byPlace = Map.groupBy(additions, ({ index }) => index);
  const added = (index: number) =>
    (byPlace.get(index) ?? []).map((addition) => addition.xml).join("");
  return parts
    .map((part, index) => added(index) + part)
    .join("")
    .replace(/<w:gridBefore\b[^>]*>/g, "");
}

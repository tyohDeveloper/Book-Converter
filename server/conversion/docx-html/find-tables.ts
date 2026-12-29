type Tag = Readonly<{ index: number; name: string; token: string }>;
type Row = Readonly<{
  /** The first cell's place in the parts, and the row's end. */
  start: number;
  end: number;
  /** Columns left out before the first cell. */
  before: number;
  /** Columns in all, with those left out. */
  width: number;
}>;
export type Table = Readonly<{
  rows: readonly Row[];
  /** Columns the table declares, which can be fewer than it uses. */
  columns: number;
  /** Where to declare more, if the table declares any. */
  gridEnd: number | undefined;
  firstRow: number | undefined;
}>;

/** The most columns Word allows, so a false span cannot fill the memory. */
const maxSpan = 63;
const readSpan = ({ token }: Tag) =>
  Math.min(Number(/\sw:val=["'](\d+)["']/.exec(token)?.[1] ?? 0), maxSpan);

/** Lists tags without tracked changes, which repeat the older properties. */
function listTags(parts: readonly string[]): readonly Tag[] {
  let isOld = false;
  return parts.flatMap((token, index) => {
    const name = /^<(\/?[\w:]+)/.exec(token)?.[1] ?? "";
    if (/^\/?w:(?:tblGrid|trPr|tcPr)Change$/.test(name))
      isOld = !name.startsWith("/") && !token.endsWith("/>");
    return isOld || name === "" ? [] : [{ index, name, token }];
  });
}

/** Collects each table's own tags, without those of a table inside it. */
function groupByTable(tags: readonly Tag[]): readonly (readonly Tag[])[] {
  const found: Tag[][] = [];
  const open: Tag[][] = [];
  for (const tag of tags) {
    if (tag.name === "w:tbl") {
      const table: Tag[] = [];
      found.push(table);
      open.push(table);
    } else if (tag.name === "/w:tbl") open.pop();
    else open.at(-1)?.push(tag);
  }
  return found;
}

function measureRow(tags: readonly Tag[]): Row {
  const cells = tags.filter(({ name }) => name === "w:tc");
  const gap = tags.find(({ name }) => name === "w:gridBefore");
  const before = gap ? readSpan(gap) : 0;
  // A span is inside a cell, which counts as one column already.
  const spanned = tags
    .filter(({ name }) => name === "w:gridSpan")
    .reduce((sum, tag) => sum + Math.max(0, readSpan(tag) - 1), 0);
  const end = tags.at(-1)?.index ?? 0;
  const width = before + cells.length + spanned;
  return { start: cells[0]?.index ?? end, end, before, width };
}

function measureTable(tags: readonly Tag[]): Table {
  const find = (wanted: string) =>
    tags.find(({ name }) => name === wanted)?.index;
  const rows: Row[] = [];
  let first = 0;
  for (const [place, { name }] of tags.entries()) {
    if (name === "w:tr") first = place;
    if (name === "/w:tr") rows.push(measureRow(tags.slice(first, place + 1)));
  }
  const columns = tags.filter(({ name }) => name === "w:gridCol").length;
  return { rows, columns, gridEnd: find("/w:tblGrid"), firstRow: find("w:tr") };
}

/** Measures every table, and any table inside one, in XML cut into parts. */
export function findTables(parts: readonly string[]): readonly Table[] {
  return groupByTable(listTags(parts)).map(measureTable);
}

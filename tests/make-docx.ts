import { crc32 } from "node:zlib";

const word = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const office =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const drawing =
  "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing";
const packageTypes = "http://schemas.openxmlformats.org/package/2006";
const documentType =
  "application/vnd.openxmlformats-officedocument.wordprocessingml";

const style = (id: string, name: string, basedOn = "") =>
  `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/>${
    basedOn && `<w:basedOn w:val="${basedOn}"/>`
  }</w:style>`;
const styles = [
  style("Title", "Title"),
  style("Subtitle", "Subtitle"),
  style("Heading1", "heading 1"),
  style("Chapter", "Chapter Name", "Heading1"),
  style("Quote", "Quote"),
].join("");
const numbering =
  '<w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>';

const wrap = (name: string, content: string) =>
  `<w:${name} xmlns:w="${word}" xmlns:r="${office}" xmlns:wp="${drawing}">${content}</w:${name}>`;
const override = (part: string, type: string) =>
  `<Override PartName="/word/${part}.xml" ContentType="${documentType}.${type}+xml"/>`;
const relate = (id: string, type: string, target: string, mode = "") =>
  `<Relationship Id="${id}" Type="${office}/${type}" Target="${target}"${mode}/>`;
const relations = (content: string) =>
  `<Relationships xmlns="${packageTypes}/relationships">${content}</Relationships>`;

/** One stored, uncompressed ZIP entry and its line in the directory. */
function makeEntry(name: string, content: Buffer, offset: number) {
  const fields = Buffer.alloc(26);
  fields.writeUInt16LE(20, 0);
  fields.writeUInt32LE(crc32(content), 10);
  fields.writeUInt32LE(content.length, 14);
  fields.writeUInt32LE(content.length, 18);
  fields.writeUInt16LE(name.length, 22);
  const place = Buffer.alloc(14);
  place.writeUInt32LE(offset, 10);
  const label = Buffer.from(name);
  return {
    local: Buffer.concat([Buffer.from("PK\x03\x04"), fields, label, content]),
    listed: Buffer.concat([
      Buffer.from("PK\x01\x02\x14\x00"),
      fields,
      place.subarray(0, 14),
      label,
    ]),
  };
}

function zip(parts: Readonly<Record<string, string | Buffer>>): Buffer {
  const locals: Buffer[] = [];
  const listed: Buffer[] = [];
  let offset = 0;
  for (const [name, content] of Object.entries(parts)) {
    const entry = makeEntry(name, Buffer.from(content), offset);
    locals.push(entry.local);
    listed.push(entry.listed);
    offset += entry.local.length;
  }
  const directory = Buffer.concat(listed);
  const end = Buffer.alloc(22);
  end.write("PK\x05\x06", "latin1");
  end.writeUInt16LE(listed.length, 8);
  end.writeUInt16LE(listed.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}

type Extras = Readonly<{
  /** Targets of links, named link0, link1 and so on. */
  links?: readonly string[];
  footnote?: string;
  /** A PNG, related as "picture". */
  picture?: Buffer;
  /** The content of the file's properties. */
  properties?: string;
}>;

/** A Word file with the given body XML. */
export function makeDocx(
  body: string,
  {
    links = [],
    footnote = "",
    picture = Buffer.alloc(0),
    properties = "",
  }: Extras = {},
): Buffer {
  const external = ' TargetMode="External"';
  return zip({
    "[Content_Types].xml": `<Types xmlns="${packageTypes}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${override("document", "document.main")}${override("styles", "styles")}${override("numbering", "numbering")}${override("footnotes", "footnotes")}</Types>`,
    "_rels/.rels": relations(
      relate("main", "officeDocument", "word/document.xml"),
    ),
    "word/_rels/document.xml.rels": relations(
      relate("styles", "styles", "styles.xml") +
        relate("numbering", "numbering", "numbering.xml") +
        relate("footnotes", "footnotes", "footnotes.xml") +
        relate("picture", "image", "media/picture.png") +
        links
          .map((target, index) =>
            relate(`link${String(index)}`, "hyperlink", target, external),
          )
          .join(""),
    ),
    "word/document.xml": wrap("document", `<w:body>${body}</w:body>`),
    "word/styles.xml": wrap("styles", styles),
    "word/numbering.xml": wrap("numbering", numbering),
    "word/footnotes.xml": wrap(
      "footnotes",
      `<w:footnote w:id="2"><w:p><w:r><w:t>${footnote}</w:t></w:r></w:p></w:footnote>`,
    ),
    "word/media/picture.png": picture,
    "docProps/core.xml": `<cp:coreProperties xmlns:cp="${packageTypes}/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">${properties}</cp:coreProperties>`,
  });
}

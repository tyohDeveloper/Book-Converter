/** Comments, CDATA, tags (a quoted ">" does not end one) and text. */
const tokens =
  /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<(?:"[^"]*"|'[^']*'|[^>"'])*>|[^<]+/g;

/** An open element, with what belongs after it, such as its text boxes. */
type Frame = Readonly<{
  parts: string[];
  boxes: string[];
  /** Inside a fallback, where Word repeats a text box for old versions. */
  isRepeat: boolean;
}>;
type Handler = (frames: Frame[], token: string) => void;

const open = (frames: Frame[], parts: string[], isRepeat = false) => {
  const isInRepeat = isRepeat || frames.at(-1)?.isRepeat === true;
  frames.push({ parts, boxes: [], isRepeat: isInRepeat });
};
/** Ends the innermost frame, but never the one around the whole document. */
const close = (frames: Frame[]) =>
  frames.length > 1 ? frames.pop() : undefined;
const append = (frames: Frame[], ...parts: string[]) => {
  frames.at(-1)?.parts.push(parts.join(""));
};
const textRun = (text: string) =>
  `<w:r><w:t xml:space="preserve">${text}</w:t></w:r>`;
const ignore = () => undefined;

// eslint-disable-next-line no-restricted-syntax -- pure: a constant table
const handlers: ReadonlyMap<string, Handler> = new Map<string, Handler>([
  [
    "w:p",
    (frames, token) => {
      open(frames, [token]);
    },
  ],
  [
    "/w:p",
    (frames, token) => {
      const closed = close(frames);
      append(frames, ...(closed?.parts ?? []), token, ...(closed?.boxes ?? []));
    },
  ],
  [
    "w:txbxContent",
    (frames) => {
      open(frames, []);
    },
  ],
  [
    "/w:txbxContent",
    (frames) => {
      const closed = close(frames);
      if (closed && !closed.isRepeat)
        frames.at(-1)?.boxes.push(closed.parts.join(""));
    },
  ],
  [
    "mc:Fallback",
    (frames, token) => {
      open(frames, [token], true);
    },
  ],
  [
    "/mc:Fallback",
    (frames, token) => {
      append(frames, ...(close(frames)?.parts ?? []), token);
    },
  ],
  // Text with a reading above it becomes "text (reading)". It sits inside a run,
  // where pandoc looks for no other run, so the outer run ends before it.
  [
    "w:ruby",
    (frames) => {
      open(frames, []);
    },
  ],
  [
    "/w:ruby",
    (frames) => {
      const closed = close(frames);
      append(
        frames,
        "</w:r>",
        ...(closed?.parts ?? []),
        ...(closed?.boxes ?? []),
        "<w:r>",
      );
    },
  ],
  [
    "w:rt",
    (frames) => {
      open(frames, [textRun(" (")]);
    },
  ],
  [
    "/w:rt",
    (frames) => {
      const closed = close(frames);
      frames.at(-1)?.boxes.push(...(closed?.parts ?? []), textRun(")"));
    },
  ],
  ["w:rubyBase", ignore],
  ["/w:rubyBase", ignore],
  ["w:dir", ignore],
  ["/w:dir", ignore],
  ["w:bdo", ignore],
  ["/w:bdo", ignore],
  ["w:customXml", ignore],
  ["/w:customXml", ignore],
  // bug: word-field-link-address
  ["w:fldSimple", ignore],
  ["/w:fldSimple", ignore],
]);

/**
 * Moves text that pandoc leaves out to where it reads it. The paragraphs of a
 * text box go after the paragraph that holds the box. The content of custom XML,
 * of marks for text direction and of simple fields, such as figure numbers,
 * takes their place.
 */
export function exposeText(xml: string): string {
  const frames: Frame[] = [];
  open(frames, []);
  for (const token of xml.match(tokens) ?? []) {
    const name = /^<(\/?[\w:]+)/.exec(token)?.[1] ?? "";
    const handler = token.endsWith("/>") ? append : handlers.get(name);
    (handler ?? append)(frames, token);
  }
  return frames.map(({ parts }) => parts.join("")).join("");
}

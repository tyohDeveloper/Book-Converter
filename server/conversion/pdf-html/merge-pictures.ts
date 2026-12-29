type Box = Readonly<{ x: number; y: number; width: number; height: number }>;
type Region = Readonly<{ kind: string; text: string; bbox: Box }>;

const isPicture = ({ kind }: Region) => kind === "image" || kind === "figure";

function measureOverlap(a: Box, b: Box): number {
  const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return Math.max(0, width) * Math.max(0, height);
}

/** Pictures side by side can touch, so they must share half of the smaller. */
function isSamePicture(a: Box, b: Box): boolean {
  const smaller = Math.min(a.width * a.height, b.width * b.height);
  return measureOverlap(a, b) > smaller / 2;
}

function unite(a: Box, b: Box): Box {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  const width = Math.max(a.x + a.width, b.x + b.width) - x;
  const height = Math.max(a.y + a.height, b.y + b.height) - y;
  return { x, y, width, height };
}

/**
 * The reader reports one picture several times, once for each group of labels
 * in it. This makes them one block, at the first one's place.
 */
export function mergePictures<T extends Region>(
  blocks: readonly T[],
): readonly T[] {
  return blocks.reduce<readonly T[]>((merged, block) => {
    const isSame = (other: T) =>
      isPicture(other) &&
      isPicture(block) &&
      isSamePicture(other.bbox, block.bbox);
    const first = merged.find(isSame);
    if (!first) return [...merged, block];
    const whole = {
      ...first,
      text: [first.text, block.text].filter((text) => text !== "").join("\n"),
      bbox: unite(first.bbox, block.bbox),
    };
    return merged.map((other) => (other === first ? whole : other));
  }, []);
}

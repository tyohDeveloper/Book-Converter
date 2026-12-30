type Place = Readonly<{ path: string; fragment: string }>;

const root = "http://book.invalid/";

function decode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** Finds which file of the book an address means. Null if it is outside it. */
export function resolveAddress(address: string, from: string): Place | null {
  const base = `${root}${from.split("/").map(encodeURIComponent).join("/")}`;
  const url = URL.parse(address, base);
  if (!url?.href.startsWith(root)) return null;
  return {
    path: decode(url.pathname.slice(1)),
    fragment: decode(url.hash.slice(1)),
  };
}

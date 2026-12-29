const voids =
  /^(?:area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;

/** Writes XHTML's `<a/>` as `<a></a>`; HTML would leave the first one open. */
export function closeEmptyTags(xhtml: string): string {
  return xhtml.replace(
    /<([a-z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)\/>/gi,
    (tag, name: string, attributes: string) =>
      voids.test(name) ? tag : `<${name}${attributes}></${name}>`,
  );
}

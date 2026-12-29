/** Comments, CDATA, tags (a quoted ">" does not end one) and text. */
const tokens =
  /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<(?:"[^"]*"|'[^']*'|[^>"'])*>|[^<]+/g;

/** Cuts XML into its tags and the text between them, losing nothing. */
export function splitXml(xml: string): readonly string[] {
  return xml.match(tokens) ?? [];
}

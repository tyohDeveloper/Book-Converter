/**
 * Gives a "Strict Open XML" part the names of an ordinary Word file, the only
 * ones pandoc knows. The two kinds differ in little else that matters here.
 */
export function useTransitionalNames(xml: string): string {
  // bug: word-xml-prefixes
  return xml.replace(
    /="http:\/\/purl\.oclc\.org\/ooxml\/(\w+)\//g,
    '="http://schemas.openxmlformats.org/$1/2006/',
  );
}

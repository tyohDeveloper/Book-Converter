/** Whether HTML has any text, picture or equation to show. */
export function hasContent(html: string): boolean {
  if (/<(?:img|math)\b/.test(html)) return true;
  return html.replace(/<[^>]*>/g, "").trim() !== "";
}

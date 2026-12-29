const isSafe = /^\s*(?:#|https?:|mailto:)/i;

/**
 * Leaves only links inside the page and to web and mail addresses. Pandoc
 * writes every attribute in double quotes and escapes ">" inside them.
 */
export function removeUnsafeLinks(html: string): string {
  return html.replace(/<a\b[^>]*>/g, (tag) =>
    tag.replace(/\shref="([^"]*)"/g, (attribute, address: string) =>
      isSafe.test(address) ? attribute : "",
    ),
  );
}

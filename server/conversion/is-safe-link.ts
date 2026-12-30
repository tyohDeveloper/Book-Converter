/** Whether a link stays in the page or goes to a web or mail address. */
export function isSafeLink(address: string): boolean {
  return /^\s*(?:#|https?:|mailto:)/i.test(address);
}

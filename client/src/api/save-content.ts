/** Saves the body of a reply under a name. False if there is none. */
export async function saveContent(
  response: Response | null,
  name: string,
): Promise<boolean> {
  const content = response?.ok ? await response.blob().catch(() => null) : null;
  if (!content) return false;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(content);
  link.download = name;
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(link.href);
  }, 60_000);
  return true;
}

const key = "book-converter-session";

/** This tab's session identifier. It survives a reload, not a closed tab. */
export const sessionKey = {
  read: (): string => sessionStorage.getItem(key) ?? "",
  write: (id: string): void => {
    sessionStorage.setItem(key, id);
  },
} as const;

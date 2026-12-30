/** Numbers the names that would otherwise replace one another in a folder. */
export function uniqueNames(names: readonly string[]): readonly string[] {
  return names.reduce<readonly string[]>((used, name) => {
    const taken = used.map((other) => other.toLowerCase());
    const [, base = "", extension = ""] = /^(.*?)(\.[^.]*)?$/s.exec(name) ?? [];
    const choices = [
      name,
      ...names.map((_name, i) => `${base} (${String(i + 2)})${extension}`),
    ];
    const free = choices.find(
      (choice) => !taken.includes(choice.toLowerCase()),
    );
    return [...used, free ?? name];
  }, []);
}

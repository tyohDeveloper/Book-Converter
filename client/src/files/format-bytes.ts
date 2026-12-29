const units = ["bytes", "KB", "MB", "GB"] as const;

export function formatBytes(bytes: number): string {
  const power = bytes < 1 ? 0 : Math.floor(Math.log2(bytes) / 10);
  const index = Math.min(power, units.length - 1);
  const amount = bytes / 1024 ** index;
  return `${String(Number(amount.toFixed(1)))} ${units[index] ?? ""}`;
}

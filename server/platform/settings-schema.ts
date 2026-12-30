import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { z } from "zod";

/** Settings from the environment. The default address is this machine only. */
export const settingsSchema = z.object({
  HOST: z.string().default("127.0.0.1"),
  PORT: z.coerce.number().int().min(0).max(65535).default(5000),
  // Startup empties the root, so the root is always a directory of our own
  // inside the given one. Programs run elsewhere, so it must be absolute.
  BOOK_CONVERTER_TEMP: z
    .string()
    .min(1)
    .default(tmpdir())
    .transform((path) => resolve(path, "book-converter-files")),
});

import { z } from "zod";

export const renameFileSchema = z.object({
  name: z.string().trim().min(1).max(200),
});

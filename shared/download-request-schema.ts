import { z } from "zod";

export const downloadRequestSchema = z.object({
  fileIds: z.array(z.uuid()).min(1).max(1000).readonly(),
});

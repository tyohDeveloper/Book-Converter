import { z } from "zod";

export const failureSchema = z.object({
  code: z.string(),
  message: z.string(),
});

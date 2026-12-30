import { z } from "zod";

/** What a Word file says about itself. A value it does not have is empty. */
export const wordPropertiesSchema = z
  .object({ title: z.string(), author: z.string(), language: z.string() })
  .readonly();

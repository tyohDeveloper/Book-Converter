import { z } from "zod";

export const storageUsageSchema = z.object({ bytes: z.int().nonnegative() });

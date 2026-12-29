import { z } from "zod";

export const startSessionSchema = z.object({ takeOver: z.boolean() });

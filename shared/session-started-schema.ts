import { z } from "zod";

export const sessionStartedSchema = z.object({ sessionId: z.uuid() });

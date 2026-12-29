import type { Request } from "express";
import type { ZodType } from "zod";
import type { Result } from "../../shared/result.ts";

export function readBody<T>(request: Request, schema: ZodType<T>): Result<T> {
  const parsed = schema.safeParse(request.body);
  if (parsed.success) return { ok: true, value: parsed.data };
  const message = "The request was not valid.";
  return { ok: false, failure: { code: "invalid-request", message } };
}

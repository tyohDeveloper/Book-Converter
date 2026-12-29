import type { ZodType } from "zod";
import { requestServer, type Reply } from "./request-server.ts";

export function sendJson<T>(
  method: "POST" | "PATCH",
  path: string,
  schema: ZodType<T>,
  body: unknown,
): Promise<Reply<T>> {
  const headers = { "Content-Type": "application/json" };
  return requestServer(path, schema, {
    method,
    headers,
    body: JSON.stringify(body),
  });
}

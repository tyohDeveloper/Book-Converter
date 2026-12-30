import type { ZodType } from "zod";
import { failureSchema } from "../../../shared/failure-schema.ts";
import type { Failure } from "../../../shared/result.ts";
import { sessionKey } from "../session/session-key.ts";

type ServerFailure = Readonly<{ code: string; message: string }>;
export type Reply<T> =
  | Readonly<{ ok: true; value: T }>
  | Readonly<{ ok: false; failure: Failure | ServerFailure }>;

const unreachable = {
  code: "unreachable",
  message: "The server did not answer. Check that it is running.",
} as const;

async function send(path: string, init: RequestInit): Promise<Response | null> {
  const headers = new Headers(init.headers);
  headers.set("X-Session-Id", sessionKey.read());
  return fetch(`/api/${path}`, { ...init, headers }).catch(() => null);
}

/** Sends a request and checks that the reply has the expected shape. */
export async function requestServer<T>(
  path: string,
  schema: ZodType<T>,
  init: RequestInit = {},
): Promise<Reply<T>> {
  const response = await send(path, init);
  const body: unknown = await response?.json().catch(() => null);
  if (response?.ok) {
    const parsed = schema.safeParse(body);
    if (parsed.success) return { ok: true, value: parsed.data };
  }
  const failure = failureSchema.safeParse(body);
  return { ok: false, failure: failure.data ?? unreachable };
}

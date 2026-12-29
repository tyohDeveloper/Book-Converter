import type { Response } from "express";
import type { Result } from "../../shared/result.ts";
import { statusFor } from "./status-for.ts";

export function sendResult(response: Response, result: Result<unknown>): void {
  if (result.ok) {
    response.json(result.value);
    return;
  }
  response.status(statusFor(result.failure.code)).json(result.failure);
}

import type { RequestHandler } from "express";

const headers = {
  "Content-Security-Policy":
    "default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
} as const;

export const setSecurityHeaders: RequestHandler = (request, response, next) => {
  response.set(headers);
  if (request.path.startsWith("/api/"))
    response.set("Cache-Control", "no-store");
  next();
};

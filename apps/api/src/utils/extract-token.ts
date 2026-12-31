import type { Request } from "express";

export function extractToken(
  request: Pick<Request, "headers" | "cookies">,
  cookieName: "refresh_token" | "access_token",
): string | null {
  if (request.cookies && request.cookies[cookieName]) {
    return request.cookies[cookieName];
  }

  if (request.headers.authorization?.startsWith("Bearer ")) {
    return request.headers.authorization.split(" ")[1];
  }

  return null;
}

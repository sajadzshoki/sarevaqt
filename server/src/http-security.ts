import type { INestApplication } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";
import { CSRF_COOKIE, CSRF_HEADER, parseCookies, SESSION_COOKIE } from "./cookies.js";
import { randomToken } from "./crypto-util.js";
import { loadEnv } from "./env.js";

const MUTATING = new Set(["POST", "PATCH", "PUT", "DELETE"]);

/** Hop count only. `true` would trust a client-supplied X-Forwarded-For chain. */
export function applyTrustProxy(app: INestApplication, hops: number): void {
  const instance = app.getHttpAdapter().getInstance() as { set: (key: string, value: unknown) => void };
  instance.set("trust proxy", hops === 0 ? false : hops);
}

export function clientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || "unknown";
}

export function ensureCsrfCookie(req: Request, res: Response): string {
  const env = loadEnv();
  const existing = parseCookies(req.headers.cookie)[CSRF_COOKIE];
  const token = existing || randomToken();
  if (!existing) {
    res.cookie(CSRF_COOKIE, token, {
      httpOnly: false,
      secure: env.cookieSecure,
      sameSite: env.cookieSameSite,
      path: "/",
    });
  }
  return token;
}

/**
 * Double-submit CSRF for cookie sessions. Requests without a `sid` cookie skip the
 * check; `x-client-platform` never skips it.
 */
export function csrfProtection(req: Request, res: Response, next: NextFunction): void {
  ensureCsrfCookie(req, res);
  if (!MUTATING.has(req.method)) {
    next();
    return;
  }
  const cookies = parseCookies(req.headers.cookie);
  if (!cookies[SESSION_COOKIE]) {
    next();
    return;
  }
  const header = req.headers[CSRF_HEADER];
  if (!cookies[CSRF_COOKIE] || header !== cookies[CSRF_COOKIE]) {
    res.status(403).json({ error: { code: "auth:csrf", message: "CSRF check failed" } });
    return;
  }
  next();
}

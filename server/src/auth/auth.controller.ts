import { Body, Controller, Headers, Inject, Post, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import { AuthService, type IssuedSession } from "./auth.service.js";
import { CSRF_COOKIE, parseCookies, SESSION_COOKIE } from "../cookies.js";
import { loadEnv } from "../env.js";
import { asRecord, optionalString, rejectUnknown, requiredString } from "../validate.js";
import { randomToken } from "../crypto-util.js";

@Controller("auth")
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  @Post("otp/request")
  async requestOtp(@Body() raw: unknown, @Req() req: Request) {
    const body = asRecord(raw);
    rejectUnknown(body, ["phone"]);
    return this.auth.requestOtp(requiredString(body, "phone"), "login", clientIp(req));
  }

  @Post("otp/verify")
  async verifyOtp(
    @Body() raw: unknown,
    @Res({ passthrough: true }) res: Response,
    @Headers("x-client-platform") platform?: string,
  ) {
    const body = asRecord(raw);
    rejectUnknown(body, ["requestId", "code"]);
    const issued = await this.auth.verifyOtp(requiredString(body, "requestId"), requiredString(body, "code"));
    return this.respond(res, issued, platform);
  }

  @Post("password/login")
  async loginWithPassword(
    @Body() raw: unknown,
    @Res({ passthrough: true }) res: Response,
    @Headers("x-client-platform") platform?: string,
  ) {
    const body = asRecord(raw);
    rejectUnknown(body, ["phone", "password"]);
    const issued = await this.auth.loginWithPassword(requiredString(body, "phone"), requiredString(body, "password"));
    return this.respond(res, issued, platform);
  }

  @Post("admin/login")
  async loginAdmin(
    @Body() raw: unknown,
    @Res({ passthrough: true }) res: Response,
    @Headers("x-client-platform") platform?: string,
  ) {
    const body = asRecord(raw);
    rejectUnknown(body, ["requestId", "phone", "code", "password"]);
    const issued = await this.auth.loginAdmin({
      requestId: requiredString(body, "requestId"),
      phone: requiredString(body, "phone"),
      code: requiredString(body, "code"),
      password: requiredString(body, "password"),
    });
    return this.respond(res, issued, platform);
  }

  @Post("onboarding")
  async onboarding(
    @Body() raw: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Headers("x-client-platform") platform?: string,
  ) {
    const body = asRecord(raw);
    rejectUnknown(body, ["phone", "role", "businessMode", "referralCode"]);
    const issued = await this.auth.completeOnboarding(readToken(req), {
      phone: optionalString(body, "phone"),
      role: optionalString(body, "role"),
      businessMode: optionalString(body, "businessMode"),
    });
    return this.respond(res, issued, platform);
  }

  @Post("password/otp")
  async requestPasswordOtp(@Body() raw: unknown, @Req() req: Request) {
    const body = asRecord(raw);
    rejectUnknown(body, ["phone"]);
    return this.auth.requestOtp(requiredString(body, "phone"), "password", clientIp(req));
  }

  @Post("password")
  async setPassword(@Body() raw: unknown, @Req() req: Request) {
    const body = asRecord(raw);
    rejectUnknown(body, ["phone", "requestId", "code", "password", "currentPassword"]);
    await this.auth.setPassword(readToken(req), {
      phone: requiredString(body, "phone"),
      requestId: requiredString(body, "requestId"),
      code: requiredString(body, "code"),
      password: requiredString(body, "password"),
      currentPassword: optionalString(body, "currentPassword"),
    });
    return { ok: true };
  }

  @Post("logout")
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(readToken(req));
    clearSessionCookie(res);
    return { ok: true };
  }

  private respond(res: Response, issued: IssuedSession, platform?: string) {
    if (platform === "android") {
      return { session: issued.session, isNewUser: issued.isNewUser, accessToken: issued.token };
    }
    setSessionCookie(res, issued.token, issued.maxAgeMs);
    return { session: issued.session, isNewUser: issued.isNewUser };
  }
}

export function readToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (typeof header === "string" && header.toLowerCase().startsWith("bearer ")) {
    return header.slice(7).trim() || null;
  }
  return parseCookies(req.headers.cookie)[SESSION_COOKIE] ?? null;
}

function clientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || "unknown";
}

export function cookieOptions(maxAgeMs?: number) {
  const env = loadEnv();
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    path: "/",
    ...(maxAgeMs ? { maxAge: maxAgeMs } : {}),
  };
}

export function setSessionCookie(res: Response, token: string, maxAgeMs: number): void {
  res.cookie(SESSION_COOKIE, token, cookieOptions(maxAgeMs));
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, cookieOptions());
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

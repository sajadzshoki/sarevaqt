import { Body, Controller, Get, Inject, Patch, Req } from "@nestjs/common";
import type { Request } from "express";
import { AuthService } from "../auth/auth.service.js";
import { readToken } from "../auth/auth.controller.js";
import { apiError } from "../http-error.js";
import { asRecord } from "../validate.js";

const PROFILE_FIELDS = [
  "name",
  "cityId",
  "citySelected",
  "neighborhoodId",
  "avatarUrl",
  "addressText",
  "lat",
  "lng",
] as const;

const IGNORED_IDENTITY_FIELDS = [
  "role",
  "userId",
  "id",
  "phone",
  "adminAuthenticated",
  "passwordSet",
  "businessId",
  "businessMode",
  "referralCode",
] as const;

@Controller("me")
export class MeController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  @Get()
  async getMe(@Req() req: Request) {
    const { session } = await this.auth.readSession(readToken(req));
    return session;
  }

  @Patch()
  async patchMe(@Req() req: Request, @Body() raw: unknown) {
    const body = asRecord(raw);
    const patch: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(body)) {
      if ((IGNORED_IDENTITY_FIELDS as readonly string[]).includes(key)) continue;
      if (!(PROFILE_FIELDS as readonly string[]).includes(key)) {
        throw apiError(400, "http: 400", "Unknown field");
      }
      patch[key] = value;
    }
    return this.auth.updateProfile(readToken(req), patch);
  }
}

import { Body, Controller, Get, Inject, Patch, Req } from "@nestjs/common";
import type { Request } from "express";
import { AuthService } from "../auth/auth.service.js";
import { readToken } from "../auth/auth.controller.js";
import { apiError } from "../http-error.js";
import {
  asRecord,
  requireBoolean,
  requireBoundedString,
  requireNullableBoundedString,
  requireNullableCoordinate,
} from "../validate.js";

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

const NAME_MAX = 80;
const ID_MAX = 64;
const ADDRESS_MAX = 500;
/** Resized profile photos are stored as data URLs; 256px JPEG stays well under this. */
const AVATAR_MAX = 200_000;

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
      patch[key] = parseProfileField(key, value);
    }
    return this.auth.updateProfile(readToken(req), patch);
  }
}

function parseProfileField(key: string, value: unknown): unknown {
  switch (key) {
    case "name":
      return requireBoundedString(value, NAME_MAX);
    case "cityId":
      return requireBoundedString(value, ID_MAX, false);
    case "citySelected":
      return requireBoolean(value);
    case "neighborhoodId":
      return requireNullableBoundedString(value, ID_MAX);
    case "avatarUrl":
      return requireNullableBoundedString(value, AVATAR_MAX);
    case "addressText":
      return requireBoundedString(value, ADDRESS_MAX);
    case "lat":
      return requireNullableCoordinate(value, -90, 90);
    case "lng":
      return requireNullableCoordinate(value, -180, 180);
    default:
      throw apiError(400, "http: 400", "Unknown field");
  }
}

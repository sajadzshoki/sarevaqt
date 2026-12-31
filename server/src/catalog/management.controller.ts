import { Body, Controller, Get, Inject, Param, Patch, Post, Query, Req } from "@nestjs/common";
import type { Request } from "express";
import { AuthService } from "../auth/auth.service.js";
import { readToken } from "../auth/auth.controller.js";
import { apiError } from "../http-error.js";
import { asRecord, rejectUnknown } from "../validate.js";
import {
  ManagementService,
  type AdminBusinessPatch,
  type BusinessWriteInput,
  type ServiceWriteInput,
} from "./management.service.js";

const CREATE_FIELDS = [
  "name", "category", "address", "phone", "provinceId", "cityId", "neighborhoodId",
  "mapPin", "addressText", "about", "lat", "lng", "mode",
  "logoUrl", "gallery", "documents",
  "status", "ownerId", "rating", "reviewCount", "referralCode", "userId", "role", "businessId",
] as const;

const UPDATE_FIELDS = [
  ...CREATE_FIELDS,
  "bookingHorizonDays", "commissionRate", "resubmit", "breaks",
] as const;

const SERVICE_FIELDS = [
  "id", "name", "durationMinutes", "price", "imageUrl", "paymentMode", "depositKind", "depositValue", "active",
] as const;

const ADMIN_PATCH_FIELDS = [
  "name", "category", "address", "phone", "provinceId", "cityId", "neighborhoodId",
  "mapPin", "addressText", "about", "lat", "lng", "bookingHorizonDays",
  "status", "rejectionReason", "logoUrl", "gallery",
  "commissionRateOverride", "cancellationPolicy",
  "ownerId", "rating", "reviewCount", "referralCode",
] as const;

@Controller()
export class ManagementController {
  constructor(
    @Inject(ManagementService) private readonly management: ManagementService,
    @Inject(AuthService) private readonly auth: AuthService,
  ) {}

  @Post("businesses")
  async createBusiness(@Req() req: Request, @Body() raw: unknown) {
    const { session } = await this.auth.readSession(readToken(req));
    const body = asRecord(raw);
    rejectUnknown(body, CREATE_FIELDS);
    return this.management.createBusiness(session, parseBusinessWrite(body, true));
  }

  @Get("businesses/:id/manage")
  async getManage(@Param("id") id: string, @Req() req: Request) {
    const { session } = await this.auth.readSession(readToken(req));
    return this.management.getManage(id, session);
  }

  @Patch("businesses/:id/manage")
  async updateManage(@Param("id") id: string, @Req() req: Request, @Body() raw: unknown) {
    const { session } = await this.auth.readSession(readToken(req));
    const body = asRecord(raw);
    rejectUnknown(body, UPDATE_FIELDS);
    if (body.commissionRate !== undefined && session.role !== "admin") {
      throw apiError(403, "business:forbidden", "Forbidden");
    }
    return this.management.updateBusiness(id, session, parseBusinessWrite(body, false), session.role === "admin");
  }

  @Post("businesses/:id/manage/services")
  async createService(@Param("id") id: string, @Req() req: Request, @Body() raw: unknown) {
    const { session } = await this.auth.readSession(readToken(req));
    const body = asRecord(raw);
    rejectUnknown(body, SERVICE_FIELDS);
    return this.management.saveService(id, session, parseServiceWrite(body));
  }

  @Patch("businesses/:id/manage/services/:serviceId")
  async updateService(
    @Param("id") id: string,
    @Param("serviceId") serviceId: string,
    @Req() req: Request,
    @Body() raw: unknown,
  ) {
    const { session } = await this.auth.readSession(readToken(req));
    const body = asRecord(raw);
    rejectUnknown(body, SERVICE_FIELDS);
    return this.management.saveService(id, session, parseServiceWrite(body), serviceId);
  }

  @Get("admin/businesses")
  async adminBusinesses(@Req() req: Request) {
    const { session } = await this.auth.readSession(readToken(req));
    return this.management.listAdminBusinesses(session);
  }

  @Patch("admin/businesses/:id")
  async adminUpdateBusiness(@Param("id") id: string, @Req() req: Request, @Body() raw: unknown) {
    const { session } = await this.auth.readSession(readToken(req));
    const body = asRecord(raw);
    rejectUnknown(body, ADMIN_PATCH_FIELDS);
    return this.management.updateAdminBusiness(id, session, parseAdminPatch(body));
  }

  @Get("admin/users")
  async adminUsers(@Req() req: Request) {
    const { session } = await this.auth.readSession(readToken(req));
    return this.management.listAdminUsers(session);
  }

  @Get("admin/categories")
  async adminCategories(@Req() req: Request) {
    const { session } = await this.auth.readSession(readToken(req));
    return this.management.listAdminCategories(session);
  }

  @Get("admin/locations")
  async adminLocations(@Req() req: Request) {
    const { session } = await this.auth.readSession(readToken(req));
    return this.management.listAdminLocations(session);
  }

  @Get("admin/policy")
  async adminPolicy(@Req() req: Request) {
    const { session } = await this.auth.readSession(readToken(req));
    return this.management.getAdminPolicy(session);
  }

  @Get("admin/activity")
  async adminActivity(@Req() req: Request) {
    const { session } = await this.auth.readSession(readToken(req));
    return this.management.listAdminActivity(session);
  }

  @Get("admin/bookings")
  async adminBookings(@Req() req: Request) {
    const { session } = await this.auth.readSession(readToken(req));
    return this.management.emptyAdminBookings(session);
  }

  @Get("admin/finance")
  async adminFinance(@Req() req: Request, @Query("period") period?: string) {
    const { session } = await this.auth.readSession(readToken(req));
    return this.management.emptyAdminFinance(session, period ?? "month");
  }

  @Get("admin/notifications")
  async adminNotifications(@Req() req: Request) {
    const { session } = await this.auth.readSession(readToken(req));
    return this.management.listAdminNotifications(session);
  }

  @Patch("admin/notifications/:id")
  async adminNotificationRead(@Param("id") id: string, @Req() req: Request, @Body() raw: unknown) {
    const { session } = await this.auth.readSession(readToken(req));
    const body = asRecord(raw);
    rejectUnknown(body, ["read"]);
    return this.management.markAdminNotificationRead(id, session);
  }

  @Post("admin/category-changes/:id/approve")
  async approveCategoryChange(@Param("id") id: string, @Req() req: Request) {
    const { session } = await this.auth.readSession(readToken(req));
    return this.management.approveCategoryChange(id, session);
  }

  @Post("admin/category-changes/:id/reject")
  async rejectCategoryChange(@Param("id") id: string, @Req() req: Request, @Body() raw: unknown) {
    const { session } = await this.auth.readSession(readToken(req));
    const body = asRecord(raw);
    rejectUnknown(body, ["reason"]);
    const reason = typeof body.reason === "string" ? body.reason : "";
    return this.management.rejectCategoryChange(id, session, reason);
  }
}

function parseBusinessWrite(body: Record<string, unknown>, required: boolean): BusinessWriteInput {
  const input: BusinessWriteInput = {};
  if (required || body.name !== undefined) input.name = requireText(body.name, "business:invalid");
  if (required || body.category !== undefined) input.category = requireText(body.category, "business:invalid");
  if (required || body.address !== undefined) input.address = requireText(body.address, "business:invalid");
  if (required || body.phone !== undefined) input.phone = requireText(body.phone, "business:invalid_phone");
  if (required || body.provinceId !== undefined) input.provinceId = requireText(body.provinceId, "business:invalid_location");
  if (required || body.cityId !== undefined) input.cityId = requireText(body.cityId, "business:invalid_location");
  if (body.neighborhoodId !== undefined) {
    input.neighborhoodId = body.neighborhoodId === null || body.neighborhoodId === ""
      ? null
      : requireText(body.neighborhoodId, "business:invalid_location");
  }
  if (required || body.mapPin !== undefined) input.mapPin = requireText(body.mapPin, "business:invalid_location");
  if (body.addressText !== undefined) input.addressText = optionalText(body.addressText);
  if (body.about !== undefined) input.about = optionalText(body.about);
  if (required || body.lat !== undefined) input.lat = requireCoord(body.lat, -90, 90);
  if (required || body.lng !== undefined) input.lng = requireCoord(body.lng, -180, 180);
  if (body.mode !== undefined) {
    if (body.mode !== "booking" && body.mode !== "showcase") throw apiError(400, "business:invalid", "Invalid mode");
    input.mode = body.mode;
  }
  if (body.bookingHorizonDays !== undefined) {
    if (typeof body.bookingHorizonDays !== "number") throw apiError(400, "business:invalid_horizon", "Invalid horizon");
    input.bookingHorizonDays = body.bookingHorizonDays;
  }
  if (body.resubmit !== undefined) {
    if (typeof body.resubmit !== "boolean") throw apiError(400, "business:invalid", "Invalid resubmit");
    input.resubmit = body.resubmit;
  }
  input.documents = body.documents;
  input.logoUrl = body.logoUrl;
  input.gallery = body.gallery;
  return input;
}

function parseAdminPatch(body: Record<string, unknown>): AdminBusinessPatch {
  const input: AdminBusinessPatch = parseBusinessWrite(body, false);
  if (body.status !== undefined) {
    if (typeof body.status !== "string") throw apiError(400, "admin:invalid_status", "Invalid status");
    input.status = body.status;
  }
  if (body.rejectionReason !== undefined) input.rejectionReason = optionalText(body.rejectionReason);
  if (body.commissionRateOverride !== undefined) {
    if (body.commissionRateOverride !== null && typeof body.commissionRateOverride !== "number") {
      throw apiError(400, "admin:invalid_commission", "Invalid commission");
    }
    input.commissionRateOverride = body.commissionRateOverride as number | null;
  }
  if (body.cancellationPolicy !== undefined) {
    if (body.cancellationPolicy === null) input.cancellationPolicy = null;
    else if (!body.cancellationPolicy || typeof body.cancellationPolicy !== "object" || Array.isArray(body.cancellationPolicy)) {
      throw apiError(400, "admin:invalid_policy", "Invalid policy");
    } else {
      const policy = body.cancellationPolicy as Record<string, unknown>;
      input.cancellationPolicy = {
        freeWindowHours: Number(policy.freeWindowHours),
        depositRefundPercent: Number(policy.depositRefundPercent),
        noShowRefundPercent: Number(policy.noShowRefundPercent),
      };
    }
  }
  return input;
}

function parseServiceWrite(body: Record<string, unknown>): ServiceWriteInput {
  if (typeof body.name !== "string") throw apiError(400, "business:invalid_service", "Invalid service");
  const input: ServiceWriteInput = { name: body.name };
  if (body.durationMinutes !== undefined) {
    if (body.durationMinutes !== null && typeof body.durationMinutes !== "number") {
      throw apiError(400, "business:invalid_service", "Invalid service");
    }
    input.durationMinutes = body.durationMinutes as number | null;
  }
  if (body.price !== undefined) {
    if (body.price !== null && typeof body.price !== "number") {
      throw apiError(400, "business:invalid_service", "Invalid service");
    }
    input.price = body.price as number | null;
  }
  if (body.paymentMode !== undefined) {
    if (body.paymentMode !== "none" && body.paymentMode !== "deposit") {
      throw apiError(400, "business:invalid_service", "Invalid service");
    }
    input.paymentMode = body.paymentMode;
  }
  if (body.depositKind !== undefined) {
    if (body.depositKind !== "percent" && body.depositKind !== "fixed") {
      throw apiError(400, "business:invalid_deposit", "Invalid deposit");
    }
    input.depositKind = body.depositKind;
  }
  if (body.depositValue !== undefined) {
    if (typeof body.depositValue !== "number") throw apiError(400, "business:invalid_deposit", "Invalid deposit");
    input.depositValue = body.depositValue;
  }
  if (body.active !== undefined) {
    if (typeof body.active !== "boolean") throw apiError(400, "business:invalid_service", "Invalid service");
    input.active = body.active;
  }
  input.imageUrl = body.imageUrl;
  return input;
}

function requireText(value: unknown, code: string): string {
  if (typeof value !== "string" || !value.trim()) throw apiError(400, code, "Invalid body");
  return value;
}

function optionalText(value: unknown): string {
  if (typeof value !== "string") throw apiError(400, "business:invalid", "Invalid body");
  return value;
}

function requireCoord(value: unknown, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
    throw apiError(400, "business:invalid_location", "Invalid location");
  }
  return value;
}

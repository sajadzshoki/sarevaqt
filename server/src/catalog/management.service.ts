import { Inject, Injectable } from "@nestjs/common";
import {
  Prisma,
  type Business,
  type BusinessCategoryChangeRequest,
  type BusinessMode,
  type DepositKind,
  type Notification,
  type PaymentMode,
  type PlatformPolicy,
  type Service,
} from "@prisma/client";
import { randomId, randomReferralCode } from "../crypto-util.js";
import { apiError } from "../http-error.js";
import { isValidPhone, normalizePhone } from "../phone.js";
import { publishCategoryChangeRequested } from "../notifications/events.js";
import { PrismaService } from "../prisma.service.js";
import type { SessionView } from "../session-view.js";
import { approximateBusinessPosition, publicAddressLabel } from "./privacy.js";
import { activeCatalogFields, SERVICE_DURATION_MAX, SERVICE_PRICE_MAX } from "./catalog-fields.js";
import { readPolicy, toPolicyView } from "./policy.js";

const NAME_MAX = 80;
const TEXT_MAX = 500;
const ABOUT_MAX = 2000;
const ID_MAX = 64;
const STATUSES = new Set(["pending", "approved", "rejected", "suspended"]);

const BUSINESS_INCLUDE = {
  services: { orderBy: { id: "asc" as const } },
  amenities: true,
  gallery: { orderBy: { sortOrder: "asc" as const } },
  city: { select: { lat: true, lng: true } },
  neighborhood: { select: { lat: true, lng: true } },
  categoryChanges: { orderBy: { createdAt: "desc" as const }, take: 8 },
};

type BusinessRow = Business & {
  services: Service[];
  amenities: { amenityKey: string }[];
  gallery: { url: string }[];
  city: { lat: number | null; lng: number | null };
  neighborhood: { lat: number | null; lng: number | null } | null;
  categoryChanges: BusinessCategoryChangeRequest[];
};

export interface BusinessWriteInput {
  name?: string;
  category?: string;
  address?: string;
  phone?: string;
  provinceId?: string;
  cityId?: string;
  neighborhoodId?: string | null;
  mapPin?: string;
  addressText?: string;
  about?: string;
  lat?: number | null;
  lng?: number | null;
  mode?: BusinessMode;
  bookingHorizonDays?: number;
  resubmit?: boolean;
  documents?: unknown;
  logoUrl?: unknown;
  gallery?: unknown;
}

export interface ServiceWriteInput {
  name: string;
  durationMinutes?: number | null;
  price?: number | null;
  imageUrl?: unknown;
  paymentMode?: PaymentMode;
  depositKind?: DepositKind;
  depositValue?: number;
  active?: boolean;
}

export interface AdminBusinessPatch extends BusinessWriteInput {
  status?: string;
  rejectionReason?: string;
  commissionRateOverride?: number | null;
  cancellationPolicy?: { freeWindowHours: number; depositRefundPercent: number; noShowRefundPercent: number } | null;
}

@Injectable()
export class ManagementService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async createBusiness(session: SessionView, input: BusinessWriteInput) {
    const userId = requireUser(session);
    if (session.role !== "customer" && session.role !== "business") {
      throw apiError(403, "business:forbidden", "Forbidden");
    }
    const existing = await this.prisma.business.findUnique({ where: { ownerId: userId }, select: { id: true } });
    if (existing) throw apiError(409, "business:already_exists", "Business already exists");

    const mode = input.mode ?? "booking";
    const policy = await readPolicy(this.prisma);
    if (policy.businessDocumentRequired) {
      throw apiError(400, "business:document_required", "Document required");
    }
    const fields = await this.resolveWrite(null, input, true, mode);
    const id = randomId("biz");
    const referralCode = await this.uniqueReferralCode();
    const now = new Date();

    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.business.create({
          data: {
            id,
            ownerId: userId,
            name: fields.name,
            categoryId: fields.categoryId,
            categoryLabel: fields.categoryLabel,
            mode,
            status: "pending",
            phone: fields.phone,
            about: fields.about,
            address: fields.address,
            addressText: fields.addressText,
            mapPin: fields.mapPin,
            provinceId: fields.provinceId,
            cityId: fields.cityId,
            neighborhoodId: fields.neighborhoodId,
            lat: fields.lat,
            lng: fields.lng,
            mapLat: fields.mapLat,
            mapLng: fields.mapLng,
            searchText: activeCatalogFields(fields.name, []).searchText,
            logoUrl: null,
            coverUrl: "",
            bookingHorizonDays: 30,
            rating: 0,
            reviewCount: 0,
            referralCode,
            isVerified: false,
            isOpen: true,
            distanceKm: 0,
            serviceCount: 0,
            createdAt: now,
            updatedAt: now,
          },
        });
        if (mode === "booking") {
          await tx.businessAmenity.create({ data: { businessId: id, amenityKey: "online_booking" } });
        }
        await tx.user.update({
          where: { id: userId },
          data: { role: "business", businessId: id, businessMode: mode },
        });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const target = error.meta?.target;
        const fields = Array.isArray(target) ? target.map(String) : [String(target ?? "")];
        if (fields.some((field) => field.includes("owner"))) {
          throw apiError(409, "business:already_exists", "Business already exists");
        }
      }
      throw error;
    }

    return this.getManage(id, { ...session, role: "business", businessId: id, businessMode: mode });
  }

  async getManage(businessId: string, session: SessionView) {
    const row = await this.loadBusiness(businessId);
    const access = accessFor(row, session);
    if (!access.allowed) throw apiError(session.userId ? 403 : 401, session.userId ? "business:forbidden" : "auth:login_required", "Forbidden");
    if (row.status !== "approved" && access.staff && !access.owner) {
      throw apiError(403, "business:forbidden", "Forbidden");
    }
    const policy = await readPolicy(this.prisma);
    return this.toManagePayload(row, policy, access.owner);
  }

  async updateBusiness(businessId: string, session: SessionView, input: BusinessWriteInput, admin = false) {
    const row = await this.loadBusiness(businessId);
    this.requireOwnerWrite(row, session, admin);
    const mode = row.mode;
    const fields = await this.resolveWrite(row, input, false, mode);
    const policy = await readPolicy(this.prisma);
    const resubmit = input.resubmit === true && session.role === "business" && row.status === "rejected";
    if (resubmit && policy.businessDocumentRequired) {
      throw apiError(400, "business:document_required", "Document required");
    }
    const catalog = activeCatalogFields(fields.name, row.services);
    const reviewCategory = !admin && row.status === "approved";
    const categoryChanged = fields.categoryId !== row.categoryId;

    await this.prisma.$transaction(async (tx) => {
      await tx.business.update({
        where: { id: businessId },
        data: {
          name: fields.name,
          categoryId: reviewCategory ? row.categoryId : fields.categoryId,
          categoryLabel: reviewCategory ? row.categoryLabel : fields.categoryLabel,
          phone: fields.phone,
          about: fields.about,
          address: fields.address,
          addressText: fields.addressText,
          mapPin: fields.mapPin,
          provinceId: fields.provinceId,
          cityId: fields.cityId,
          neighborhoodId: fields.neighborhoodId,
          lat: fields.lat,
          lng: fields.lng,
          mapLat: fields.mapLat,
          mapLng: fields.mapLng,
          bookingHorizonDays: fields.bookingHorizonDays,
          searchText: catalog.searchText,
          serviceCount: catalog.serviceCount,
          status: resubmit ? "pending" : row.status,
          rejectionReason: resubmit ? null : row.rejectionReason,
        },
      });
      if (reviewCategory) {
        await this.syncCategoryChange(tx, row, session, fields, categoryChanged);
      } else if (categoryChanged) {
        await this.replacePendingCategoryChanges(tx, row.id);
      }
      await this.writeAudit(tx, session, "business.updated", row.id, fields.name, {
        ...(fields.name !== row.name ? { name: fields.name } : {}),
        ...(categoryChanged && !reviewCategory ? { category: fields.categoryLabel } : {}),
      });
    });

    return this.getManage(businessId, session);
  }

  async saveService(businessId: string, session: SessionView, input: ServiceWriteInput, serviceId?: string) {
    const row = await this.loadBusiness(businessId);
    this.requireOwnerWrite(row, session, session.role === "admin");
    const existing = serviceId ? row.services.find((item) => item.id === serviceId) : undefined;
    if (serviceId && !existing) throw apiError(404, "business:service_not_found", "Not found");
    const policy = await readPolicy(this.prisma);
    const service = this.normalizeService(row, existing, input, policy);
    const id = existing?.id ?? randomId("svc");

    await this.prisma.$transaction(async (tx) => {
      if (existing) {
        await tx.service.update({
          where: { id },
          data: {
            name: service.name,
            durationMinutes: service.durationMinutes,
            price: service.price,
            paymentMode: service.paymentMode,
            depositKind: service.depositKind,
            depositValue: service.depositValue,
            active: service.active,
          },
        });
      } else {
        await tx.service.create({
          data: {
            id,
            businessId,
            name: service.name,
            durationMinutes: service.durationMinutes,
            price: service.price,
            imageUrl: null,
            paymentMode: service.paymentMode,
            depositKind: service.depositKind,
            depositValue: service.depositValue,
            active: service.active,
          },
        });
      }
      const services = await tx.service.findMany({ where: { businessId }, select: { name: true, active: true } });
      const catalog = activeCatalogFields(row.name, services);
      await tx.business.update({
        where: { id: businessId },
        data: catalog,
      });
      if (session.role === "admin") {
        await this.writeAudit(tx, session, existing ? "service.updated" : "service.created", id, service.name);
      } else {
        await this.writeAudit(tx, session, existing ? "service.updated" : "service.created", id, service.name);
      }
    });

    return this.getManage(businessId, session);
  }

  async listAdminBusinesses(session: SessionView) {
    requireAdmin(session);
    const [rows, policy] = await Promise.all([
      this.prisma.business.findMany({ include: BUSINESS_INCLUDE, orderBy: [{ createdAt: "desc" }, { id: "asc" }] }),
      readPolicy(this.prisma),
    ]);
    return rows.map((row) => this.toManagePayload(row, policy, true));
  }

  async updateAdminBusiness(businessId: string, session: SessionView, input: AdminBusinessPatch) {
    requireAdmin(session);
    const row = await this.loadBusiness(businessId);
    if (!STATUSES.has(input.status ?? row.status)) {
      throw apiError(400, "admin:invalid_status", "Invalid status");
    }
    const nextStatus = (input.status ?? row.status) as Business["status"];
    const rejectionReason = nextStatus === "rejected"
      ? (input.rejectionReason?.trim() || row.rejectionReason?.trim() || "")
      : null;
    if (nextStatus === "rejected" && !rejectionReason) {
      throw apiError(400, "admin:rejection_reason_required", "Rejection reason required");
    }

    const fields = await this.resolveWrite(row, input, false, row.mode);
    let commission = row.commissionRateOverride;
    if (input.commissionRateOverride !== undefined) {
      if (row.mode === "showcase" && input.commissionRateOverride != null) {
        throw apiError(400, "admin:invalid_commission", "Invalid commission");
      }
      if (input.commissionRateOverride == null) commission = null;
      else if (!Number.isFinite(input.commissionRateOverride) || input.commissionRateOverride < 0 || input.commissionRateOverride > 100) {
        throw apiError(400, "admin:invalid_commission", "Invalid commission");
      } else {
        commission = new Prisma.Decimal(input.commissionRateOverride);
      }
    }
    let cancellation = row.cancellationPolicyOverride as Prisma.InputJsonValue | null;
    if (input.cancellationPolicy !== undefined) {
      if (input.cancellationPolicy == null) cancellation = null;
      else {
        validateCancellation(input.cancellationPolicy);
        cancellation = input.cancellationPolicy;
      }
    }

    const previousStatus = row.status;
    const approving = nextStatus === "approved" && previousStatus !== "approved";
    await this.prisma.$transaction(async (tx) => {
      await tx.business.update({
        where: { id: businessId },
        data: {
          name: fields.name,
          categoryId: fields.categoryId,
          categoryLabel: fields.categoryLabel,
          phone: fields.phone,
          about: fields.about,
          address: fields.address,
          addressText: fields.addressText,
          mapPin: fields.mapPin,
          provinceId: fields.provinceId,
          cityId: fields.cityId,
          neighborhoodId: fields.neighborhoodId,
          lat: fields.lat,
          lng: fields.lng,
          mapLat: fields.mapLat,
          mapLng: fields.mapLng,
          bookingHorizonDays: fields.bookingHorizonDays,
          searchText: activeCatalogFields(fields.name, row.services).searchText,
          serviceCount: activeCatalogFields(fields.name, row.services).serviceCount,
          status: nextStatus,
          rejectionReason,
          commissionRateOverride: commission,
          cancellationPolicyOverride: cancellation === null ? Prisma.DbNull : cancellation,
          ...(approving ? { approvedAt: new Date(), approvedBy: session.userId } : {}),
        },
      });
      if (fields.categoryId !== row.categoryId) {
        await this.replacePendingCategoryChanges(tx, row.id);
      }
      if (nextStatus !== previousStatus || rejectionReason !== row.rejectionReason) {
        await this.writeAudit(tx, session, `business.${nextStatus}`, row.id, fields.name, rejectionReason ? { reason: rejectionReason } : undefined);
      } else {
        await this.writeAudit(tx, session, "business.updated", row.id, fields.name, fields.name !== row.name ? { name: fields.name } : undefined);
      }
    });

    return this.getManage(businessId, session);
  }

  async listAdminUsers(session: SessionView) {
    requireAdmin(session);
    const rows = await this.prisma.user.findMany({
      select: { id: true, name: true, phone: true, role: true, cityId: true, businessId: true, active: true, createdAt: true },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    });
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      phone: row.phone,
      role: row.role,
      cityId: row.cityId,
      businessId: row.businessId,
      active: row.active,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  async listAdminCategories(session: SessionView) {
    requireAdmin(session);
    const rows = await this.prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      icon: row.icon,
      ...(row.imageUrl ? { imageUrl: row.imageUrl } : {}),
      active: row.active,
      sortOrder: row.sortOrder,
      showOnHome: row.showOnHome,
      ...(row.tone ? { tone: row.tone } : {}),
    }));
  }

  async listAdminLocations(session: SessionView) {
    requireAdmin(session);
    const [provinces, cities, neighborhoods] = await Promise.all([
      this.prisma.province.findMany({ orderBy: { id: "asc" } }),
      this.prisma.city.findMany({ orderBy: { id: "asc" } }),
      this.prisma.neighborhood.findMany({ orderBy: { id: "asc" } }),
    ]);
    return { provinces, cities, neighborhoods };
  }

  async getAdminPolicy(session: SessionView) {
    requireAdmin(session);
    return toPolicyView(await readPolicy(this.prisma));
  }

  async listAdminActivity(session: SessionView) {
    requireAdmin(session);
    const rows = await this.prisma.auditLog.findMany({
      include: { actor: { select: { name: true, phone: true } } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 200,
    });
    return rows.map((row) => ({
      id: row.id,
      actorId: row.actorId,
      actorName: row.actor.name || row.actor.phone,
      section: row.section,
      action: row.action,
      subjectId: row.subjectId,
      subjectName: row.subjectName,
      createdAt: row.createdAt.toISOString(),
      ...(row.metadata && typeof row.metadata === "object" ? { metadata: row.metadata as Record<string, string> } : {}),
    }));
  }

  emptyAdminBookings(session: SessionView) {
    requireAdmin(session);
    return [];
  }

  emptyAdminFinance(session: SessionView, period: string) {
    requireAdmin(session);
    const financePeriod = period === "all" ? "all" : "month";
    const empty = emptyFinance(financePeriod);
    return { total: empty, rows: [] };
  }

  private async loadBusiness(id: string): Promise<BusinessRow> {
    const row = await this.prisma.business.findUnique({ where: { id }, include: BUSINESS_INCLUDE });
    if (!row) throw apiError(404, "business:not_found", "Not found");
    return row;
  }

  private requireOwnerWrite(row: Business, session: SessionView, admin: boolean) {
    if (admin) {
      requireAdmin(session);
      return;
    }
    if (!session.userId) throw apiError(401, "auth:login_required", "Login required");
    if (session.role !== "business" || row.ownerId !== session.userId) {
      throw apiError(403, "business:forbidden", "Forbidden");
    }
    if (row.status === "suspended") throw apiError(403, "business:forbidden", "Forbidden");
  }

  private async resolveWrite(
    current: Business | null,
    input: BusinessWriteInput,
    required: boolean,
    mode: BusinessMode,
  ) {
    const name = (input.name ?? current?.name ?? "").trim();
    const categoryRaw = (input.category ?? current?.categoryLabel ?? "").trim();
    const address = (input.address ?? current?.address ?? "").trim();
    if (!name || name.length > NAME_MAX || !categoryRaw || !address || address.length > TEXT_MAX) {
      throw apiError(400, "business:invalid", "Invalid business");
    }
    const category = current && categoryRaw === current.categoryLabel
      ? await this.prisma.category.findUnique({ where: { id: current.categoryId } })
      : await this.prisma.category.findFirst({
        where: { active: true, OR: [{ id: categoryRaw }, { name: categoryRaw }] },
      });
    if (!category) throw apiError(400, "business:invalid", "Invalid category");

    const phoneRaw = input.phone ?? current?.phone ?? "";
    const phone = phoneRaw.trim() ? normalizePhone(phoneRaw) : "";
    if (required && !phone) throw apiError(400, "business:invalid_phone", "Invalid phone");
    if (phone && !isValidPhone(phone) && !/^0\d{10}$/.test(phone)) {
      throw apiError(400, "business:invalid_phone", "Invalid phone");
    }
    if (mode === "showcase" && !phone) throw apiError(400, "business:invalid_phone", "Invalid phone");

    const about = (input.about ?? current?.about ?? "").trim();
    if (about.length > ABOUT_MAX) throw apiError(400, "business:invalid", "Invalid about");

    const horizon = input.bookingHorizonDays ?? current?.bookingHorizonDays ?? 30;
    if (!Number.isInteger(horizon) || horizon < 1 || horizon > 365) {
      throw apiError(400, "business:invalid_horizon", "Invalid horizon");
    }
    if (mode === "showcase" && input.bookingHorizonDays !== undefined) {
      throw apiError(400, "business:invalid_horizon", "Invalid horizon");
    }

    const locationNeeded = required || [
      input.provinceId, input.cityId, input.neighborhoodId, input.mapPin, input.addressText, input.lat, input.lng, input.address,
    ].some((value) => value !== undefined);
    const provinceId = input.provinceId ?? current?.provinceId;
    const cityId = input.cityId ?? current?.cityId;
    const neighborhoodId = input.neighborhoodId === undefined ? current?.neighborhoodId ?? null : input.neighborhoodId;
    const addressText = (input.addressText ?? input.address ?? current?.addressText ?? address).trim();
    const mapPin = (input.mapPin ?? current?.mapPin ?? addressText).trim();
    const lat = input.lat === undefined ? current?.lat ?? null : input.lat;
    const lng = input.lng === undefined ? current?.lng ?? null : input.lng;

    if (locationNeeded || required) {
      if (!provinceId || !cityId || provinceId.length > ID_MAX || cityId.length > ID_MAX) {
        throw apiError(400, "business:invalid_location", "Invalid location");
      }
      const province = await this.prisma.province.findFirst({ where: { id: provinceId, active: true } });
      const city = await this.prisma.city.findFirst({ where: { id: cityId, provinceId, active: true } });
      if (!province || !city) throw apiError(400, "business:invalid_location", "Invalid location");
      const neighborhoods = await this.prisma.neighborhood.findMany({
        where: { cityId, active: true },
        select: { id: true, name: true, lat: true, lng: true },
      });
      const neighborhood = neighborhoods.find((item) => item.id === neighborhoodId) ?? null;
      if (neighborhoods.length === 0 ? Boolean(neighborhoodId) : !neighborhood) {
        throw apiError(400, "business:invalid_location", "Invalid location");
      }
      if (!addressText || !mapPin || lat == null || lng == null
        || !Number.isFinite(lat) || !Number.isFinite(lng)
        || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
        throw apiError(400, "business:invalid_location", "Invalid location");
      }
      const point = approximateBusinessPosition({
        cityId,
        neighborhoodId: neighborhood?.id ?? null,
        cityLat: city.lat,
        cityLng: city.lng,
        neighborhoodLat: neighborhood?.lat ?? null,
        neighborhoodLng: neighborhood?.lng ?? null,
      });
      return {
        name,
        categoryId: category.id,
        categoryLabel: category.name,
        address: publicAddressLabel(city.name, neighborhood?.name),
        addressText,
        mapPin,
        phone,
        about,
        provinceId,
        cityId,
        neighborhoodId: neighborhood?.id ?? null,
        lat,
        lng,
        mapLat: point?.mapLat ?? null,
        mapLng: point?.mapLng ?? null,
        bookingHorizonDays: horizon,
      };
    }

    const city = current?.cityId
      ? await this.prisma.city.findUnique({ where: { id: current.cityId }, select: { name: true } })
      : null;
    const neighborhood = current?.neighborhoodId
      ? await this.prisma.neighborhood.findUnique({ where: { id: current.neighborhoodId }, select: { name: true } })
      : null;
    return {
      name,
      categoryId: category.id,
      categoryLabel: category.name,
      address: city ? publicAddressLabel(city.name, neighborhood?.name) : current!.address,
      addressText: current!.addressText,
      mapPin: current!.mapPin,
      phone,
      about,
      provinceId: current!.provinceId,
      cityId: current!.cityId,
      neighborhoodId: current!.neighborhoodId,
      lat: current!.lat,
      lng: current!.lng,
      mapLat: current!.mapLat,
      mapLng: current!.mapLng,
      bookingHorizonDays: horizon,
    };
  }

  private normalizeService(
    business: Business,
    existing: Service | undefined,
    input: ServiceWriteInput,
    policy: PlatformPolicy,
  ) {
    const name = input.name.trim();
    const bookingMode = business.mode === "booking";
    const durationMinutes = input.durationMinutes === undefined ? existing?.durationMinutes ?? null : input.durationMinutes;
    const priceNumber = input.price === undefined
      ? (existing?.price == null ? null : Number(existing.price))
      : input.price;
    if (!name || name.length > NAME_MAX) throw apiError(400, "business:invalid_service", "Invalid service");
    if (durationMinutes != null && (!Number.isInteger(durationMinutes) || durationMinutes <= 0 || durationMinutes > SERVICE_DURATION_MAX)) {
      throw apiError(400, "business:invalid_service", "Invalid service");
    }
    if (priceNumber != null && (!Number.isInteger(priceNumber) || priceNumber < 0 || priceNumber > SERVICE_PRICE_MAX)) {
      throw apiError(400, "business:invalid_service", "Invalid service");
    }
    if (bookingMode && (durationMinutes == null || priceNumber == null)) {
      throw apiError(400, "business:invalid_service", "Invalid service");
    }
    const paymentMode = bookingMode ? (input.paymentMode ?? existing?.paymentMode ?? "none") : "none";
    const depositKind = paymentMode === "deposit" ? (input.depositKind ?? existing?.depositKind ?? null) : null;
    const depositValue = paymentMode === "deposit"
      ? (input.depositValue ?? existing?.depositValue ?? null)
      : null;
    if (paymentMode === "deposit") {
      if (depositKind !== "percent" && depositKind !== "fixed") {
        throw apiError(400, "business:invalid_deposit", "Invalid deposit");
      }
      if (depositValue == null || !Number.isInteger(depositValue) || depositValue < 0) {
        throw apiError(400, "business:invalid_deposit", "Invalid deposit");
      }
      const price = priceNumber ?? 0;
      if (depositKind === "percent") {
        if (depositValue < policy.depositMinPercent || depositValue > policy.depositMaxPercent || depositValue > 100) {
          throw apiError(400, "business:invalid_deposit", "Invalid deposit");
        }
      } else if (depositValue < policy.depositMinFixed || depositValue > policy.depositMaxFixed || depositValue > price) {
        throw apiError(400, "business:invalid_deposit", "Invalid deposit");
      }
    }
    return {
      name,
      durationMinutes,
      price: priceNumber == null ? null : BigInt(priceNumber),
      paymentMode,
      depositKind,
      depositValue,
      active: input.active ?? existing?.active ?? true,
    };
  }

  private toManagePayload(row: BusinessRow, policy: PlatformPolicy, owner: boolean) {
    const commissionRate = row.commissionRateOverride == null
      ? Number(policy.commissionRateDefault)
      : Number(row.commissionRateOverride);
    const payload: Record<string, unknown> = {
      id: row.id,
      name: row.name,
      ...(row.logoUrl ? { logoUrl: row.logoUrl } : {}),
      category: row.categoryLabel,
      isVerified: row.isVerified,
      rating: Number(row.rating),
      reviewCount: row.reviewCount,
      address: row.addressText || row.address,
      distanceKm: Number(row.distanceKm),
      isOpen: row.isOpen,
      gallery: {
        coverUrl: row.coverUrl,
        count: row.gallery.length,
        images: row.gallery.map((image) => image.url),
      },
      about: row.about,
      serviceCount: activeCatalogFields(row.name, row.services).serviceCount,
      services: row.services.map((service) => toService(service)),
      amenities: row.amenities.map((item) => item.amenityKey),
      mode: row.mode,
      provinceId: row.provinceId,
      cityId: row.cityId,
      ...(row.neighborhoodId ? { neighborhoodId: row.neighborhoodId } : {}),
      status: row.status,
      bookingHorizonDays: row.bookingHorizonDays,
      phone: row.phone,
      addressText: row.addressText,
      mapPin: row.mapPin,
      lat: row.lat,
      lng: row.lng,
      ownerId: row.ownerId,
      referralCode: row.referralCode,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      serverTime: new Date().toISOString(),
      contactVisibility: "full",
      scheduleRules: [],
      staff: [],
      bookings: [],
      reviews: [],
      documents: [],
    };
    if (row.rejectionReason) payload.rejectionReason = row.rejectionReason;
    if (row.approvedAt) payload.approvedAt = row.approvedAt.toISOString();
    if (row.approvedBy) payload.approvedBy = row.approvedBy;
    if (owner) {
      payload.commissionRate = commissionRate;
      if (row.commissionRateOverride != null) payload.commissionRateOverride = Number(row.commissionRateOverride);
      if (row.cancellationPolicyOverride) payload.cancellationPolicy = row.cancellationPolicyOverride;
      const categoryChange = ownerCategoryChange(row.categoryChanges);
      if (categoryChange) payload.categoryChange = categoryChange;
    } else {
      delete payload.documents;
      delete payload.referralCode;
    }
    return payload;
  }

  private async uniqueReferralCode(): Promise<string> {
    for (let i = 0; i < 12; i += 1) {
      const code = randomReferralCode();
      const [user, business] = await Promise.all([
        this.prisma.user.findUnique({ where: { referralCode: code }, select: { id: true } }),
        this.prisma.business.findUnique({ where: { referralCode: code }, select: { id: true } }),
      ]);
      if (!user && !business) return code;
    }
    throw apiError(500, "internal", "Internal server error");
  }

  async listAdminNotifications(session: SessionView) {
    requireAdmin(session);
    const rows = await this.prisma.notification.findMany({
      where: { recipientUserId: session.userId ?? "" },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    return rows.map((row) => toNotification(row));
  }

  async markAdminNotificationRead(notificationId: string, session: SessionView) {
    requireAdmin(session);
    const row = await this.prisma.notification.findUnique({ where: { id: notificationId } });
    if (!row || row.recipientUserId !== session.userId) {
      throw apiError(404, "admin:not_found", "Not found");
    }
    const updated = await this.prisma.notification.update({
      where: { id: notificationId },
      data: { read: true },
    });
    return toNotification(updated);
  }

  async approveCategoryChange(requestId: string, session: SessionView) {
    requireAdmin(session);
    const request = await this.loadCategoryChange(requestId);
    const row = await this.loadBusiness(request.businessId);
    await this.prisma.$transaction(async (tx) => {
      await this.claimPendingCategoryChange(tx, request.id, {
        status: "approved",
        reviewedBy: session.userId,
        reviewedAt: new Date(),
        rejectionReason: null,
      });
      await tx.business.update({
        where: { id: row.id },
        data: {
          categoryId: request.toCategoryId,
          categoryLabel: request.toCategoryLabel,
        },
      });
      await tx.notification.updateMany({
        where: { requestId: request.id },
        data: { requestStatus: "approved", read: true },
      });
      await this.writeAudit(tx, session, "business.category_change_approved", row.id, row.name, {
        from: request.fromCategoryLabel,
        to: request.toCategoryLabel,
      });
    });
    return this.getManage(row.id, session);
  }

  async rejectCategoryChange(requestId: string, session: SessionView, reason: string) {
    requireAdmin(session);
    const rejectionReason = reason.trim();
    if (!rejectionReason) throw apiError(400, "admin:rejection_reason_required", "Rejection reason required");
    const request = await this.loadCategoryChange(requestId);
    const row = await this.loadBusiness(request.businessId);
    await this.prisma.$transaction(async (tx) => {
      await this.claimPendingCategoryChange(tx, request.id, {
        status: "rejected",
        rejectionReason,
        reviewedBy: session.userId,
        reviewedAt: new Date(),
      });
      await tx.notification.updateMany({
        where: { requestId: request.id },
        data: { requestStatus: "rejected", reason: rejectionReason, read: true },
      });
      await this.writeAudit(tx, session, "business.category_change_rejected", row.id, row.name, {
        reason: rejectionReason,
        requested: request.toCategoryLabel,
      });
    });
    return this.getManage(row.id, session);
  }

  private async syncCategoryChange(
    tx: Prisma.TransactionClient,
    row: BusinessRow,
    session: SessionView,
    fields: { categoryId: string; categoryLabel: string; name: string },
    categoryChanged: boolean,
  ) {
    const pending = row.categoryChanges.find((item) => item.status === "pending");
    if (!categoryChanged) {
      if (pending) await this.replacePendingCategoryChanges(tx, row.id);
      return;
    }
    if (pending?.toCategoryId === fields.categoryId) return;
    await this.replacePendingCategoryChanges(tx, row.id);
    const requestId = randomId("cchg");
    await tx.businessCategoryChangeRequest.create({
      data: {
        id: requestId,
        businessId: row.id,
        fromCategoryId: row.categoryId,
        fromCategoryLabel: row.categoryLabel,
        toCategoryId: fields.categoryId,
        toCategoryLabel: fields.categoryLabel,
        status: "pending",
        requestedBy: session.userId!,
      },
    });
    await publishCategoryChangeRequested(tx, {
      businessId: row.id,
      businessName: fields.name,
      fromCategory: row.categoryLabel,
      toCategory: fields.categoryLabel,
      requestId,
    });
    await this.writeAudit(tx, session, "business.category_change_requested", row.id, fields.name, {
      from: row.categoryLabel,
      to: fields.categoryLabel,
    });
  }

  private async replacePendingCategoryChanges(tx: Prisma.TransactionClient, businessId: string) {
    const pending = await tx.businessCategoryChangeRequest.findMany({
      where: { businessId, status: "pending" },
      select: { id: true },
    });
    if (!pending.length) return;
    await tx.businessCategoryChangeRequest.updateMany({
      where: { businessId, status: "pending" },
      data: { status: "replaced", reviewedAt: new Date() },
    });
    await tx.notification.updateMany({
      where: { requestId: { in: pending.map((item) => item.id) } },
      data: { requestStatus: "replaced" },
    });
  }

  private async loadCategoryChange(requestId: string) {
    const request = await this.prisma.businessCategoryChangeRequest.findUnique({ where: { id: requestId } });
    if (!request) throw apiError(404, "admin:not_found", "Not found");
    return request;
  }

  private async claimPendingCategoryChange(
    tx: Prisma.TransactionClient,
    requestId: string,
    data: {
      status: "approved" | "rejected";
      reviewedBy: string | null;
      reviewedAt: Date;
      rejectionReason: string | null;
    },
  ) {
    const claimed = await tx.businessCategoryChangeRequest.updateMany({
      where: { id: requestId, status: "pending" },
      data,
    });
    if (claimed.count !== 1) throw apiError(409, "admin:category_change_not_pending", "Not pending");
  }

  private async writeAudit(
    tx: Prisma.TransactionClient,
    session: SessionView,
    action: string,
    subjectId: string,
    subjectName: string,
    metadata?: Record<string, string>,
  ) {
    if (!session.userId) return;
    await tx.auditLog.create({
      data: {
        id: randomId("audit"),
        actorId: session.userId,
        section: "businesses",
        action,
        subjectId,
        subjectName,
        ...(metadata && Object.keys(metadata).length ? { metadata } : {}),
      },
    });
  }
}

function requireUser(session: SessionView): string {
  if (!session.userId) throw apiError(401, "auth:login_required", "Login required");
  return session.userId;
}

export function requireAdmin(session: SessionView): void {
  if (session.role !== "admin" || !session.userId || session.adminAuthenticated !== true) {
    throw apiError(403, "admin:forbidden", "Forbidden");
  }
}

function accessFor(row: Business, session: SessionView) {
  const admin = session.role === "admin" && Boolean(session.userId) && session.adminAuthenticated === true;
  const owner = session.role === "business" && Boolean(session.userId) && row.ownerId === session.userId;
  const staff = session.role === "staff" && Boolean(session.userId) && session.businessId === row.id;
  return { owner: admin || owner, staff, allowed: admin || owner || staff };
}

function ownerCategoryChange(rows: BusinessCategoryChangeRequest[]) {
  const latest = rows[0];
  if (latest?.status === "pending") {
    return { id: latest.id, status: "pending" as const, requestedCategory: latest.toCategoryLabel };
  }
  if (latest?.status === "rejected") {
    return {
      id: latest.id,
      status: "rejected" as const,
      requestedCategory: latest.toCategoryLabel,
      rejectionReason: latest.rejectionReason ?? "",
    };
  }
  return undefined;
}

function toNotification(row: Notification) {
  return {
    id: row.id,
    kind: row.kind,
    recipientUserId: row.recipientUserId,
    ...(row.bookingId ? { bookingId: row.bookingId } : {}),
    businessId: row.businessId,
    businessName: row.businessName,
    ...(row.status ? { status: row.status } : {}),
    ...(row.businessStatus ? { businessStatus: row.businessStatus } : {}),
    ...(row.staffName ? { staffName: row.staffName } : {}),
    ...(row.invitationStatus ? { invitationStatus: row.invitationStatus } : {}),
    ...(row.previousStatus ? { previousStatus: row.previousStatus } : {}),
    ...(row.reason ? { reason: row.reason } : {}),
    titleKey: row.titleKey,
    messageKey: row.messageKey,
    ...(row.title ? { title: row.title } : {}),
    ...(row.body ? { body: row.body } : {}),
    ...(row.fromCategory ? { fromCategory: row.fromCategory } : {}),
    ...(row.toCategory ? { toCategory: row.toCategory } : {}),
    ...(row.requestId ? { categoryChangeRequestId: row.requestId } : {}),
    ...(row.requestStatus ? { categoryChangeStatus: row.requestStatus } : {}),
    createdAt: row.createdAt.toISOString(),
    read: row.read,
  };
}

function toService(row: Service) {
  return {
    id: row.id,
    businessId: row.businessId,
    name: row.name,
    ...(row.durationMinutes == null ? {} : { durationMinutes: row.durationMinutes }),
    ...(row.price == null ? {} : { price: Number(row.price) }),
    ...(row.imageUrl ? { imageUrl: row.imageUrl } : {}),
    paymentMode: row.paymentMode,
    ...(row.depositKind ? { depositKind: row.depositKind } : {}),
    ...(row.depositValue == null ? {} : { depositValue: row.depositValue }),
    active: row.active,
  };
}

function validateCancellation(policy: { freeWindowHours: number; depositRefundPercent: number; noShowRefundPercent: number }) {
  if (!Number.isInteger(policy.freeWindowHours) || policy.freeWindowHours < 0
    || !Number.isInteger(policy.depositRefundPercent) || policy.depositRefundPercent < 0 || policy.depositRefundPercent > 100
    || !Number.isInteger(policy.noShowRefundPercent) || policy.noShowRefundPercent < 0 || policy.noShowRefundPercent > 100) {
    throw apiError(400, "admin:invalid_policy", "Invalid policy");
  }
}

function emptyFinance(period: "month" | "all") {
  return {
    serverTime: new Date().toISOString(),
    period,
    onlinePayments: 0,
    packageSales: 0,
    grossCommission: 0,
    commissionReversed: 0,
    commission: 0,
    referralSubsidy: 0,
    netCommission: 0,
    refunds: 0,
    businessShare: 0,
    manualBookings: 0,
    entries: [],
  };
}

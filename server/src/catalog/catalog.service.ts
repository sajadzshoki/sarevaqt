import { Inject, Injectable, Logger } from "@nestjs/common";
import { Prisma, type Business, type Category, type Service } from "@prisma/client";
import { apiError } from "../http-error.js";
import { PrismaService } from "../prisma.service.js";
import type { SessionView } from "../session-view.js";
import { loadEnv } from "../env.js";
import { haversineKm } from "./distance.js";
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, pageMeta, type PageQuery } from "./pagination.js";
import { normalizePersianSearch } from "./persian-search.js";
import {
  projectBusinessDetail,
  projectBusinessSummaryPrivacy,
  publicAddressLabel,
  publicDistanceCoordinates,
  type DetailSource,
  type SummarySource,
} from "./privacy.js";

const ALL_CATEGORY = {
  id: "all",
  name: "همه",
  icon: "grid",
  imageUrl: "/media/categories/grid.png",
  sortOrder: 0,
  showOnHome: true,
  active: true,
  tone: "violet",
};

const AMENITY_KEYS = new Set(["online_booking", "card_payment", "refreshments", "wifi", "parking"]);
const SORT_FIELDS = new Set(["rating", "distance"]);
const HOME_NEARBY_LIMIT = DEFAULT_PAGE_SIZE;

export interface DiscoveryQuery {
  cityId: string;
  neighborhoodId?: string;
  query?: string;
  categoryId?: string;
  mode?: "booking" | "showcase";
  minRating?: number;
  minReviews?: number;
  verified?: boolean;
  open?: boolean;
  amenities?: string[];
  sort?: "rating" | "distance";
  lat?: number;
  lng?: number;
  page: PageQuery;
}

type BusinessListRow = Business & {
  services: Service[];
  amenities: { amenityKey: string }[];
  city: { lat: number | null; lng: number | null; name?: string };
  neighborhood: { lat: number | null; lng: number | null; name?: string } | null;
};

const BUSINESS_LIST_INCLUDE = {
  services: { where: { active: true }, orderBy: { id: "asc" as const } },
  amenities: true,
  city: { select: { lat: true, lng: true } },
  neighborhood: { select: { lat: true, lng: true } },
};

@Injectable()
export class CatalogService {
  private readonly logger = new Logger(CatalogService.name);

  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async listProvinces() {
    this.logCount("locations/provinces");
    const rows = await this.prisma.province.findMany({
      where: { active: true },
      select: { id: true, name: true, active: true },
      orderBy: [{ id: "asc" }],
    });
    return rows;
  }

  async listCities() {
    this.logCount("locations/cities");
    return this.prisma.city.findMany({
      where: { active: true },
      select: { id: true, name: true, provinceId: true, lat: true, lng: true, active: true },
      orderBy: [{ id: "asc" }],
    });
  }

  async listNeighborhoods(cityId: string) {
    this.logCount("locations/neighborhoods");
    return this.prisma.neighborhood.findMany({
      where: { cityId, active: true },
      select: { id: true, name: true, cityId: true, lat: true, lng: true, active: true },
      orderBy: [{ id: "asc" }],
    });
  }

  async listCategories(page: PageQuery) {
    this.logCount("categories");
    const where = { active: true };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.category.count({ where }),
      this.prisma.category.findMany({
        where,
        select: {
          id: true,
          name: true,
          icon: true,
          imageUrl: true,
          tone: true,
          active: true,
          sortOrder: true,
          showOnHome: true,
        },
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
        skip: page.offset,
        take: page.limit,
      }),
    ]);
    return {
      items: rows.map((row) => this.toCategory(row)),
      ...pageMeta(total, page, rows.length),
    };
  }

  async getCategory(id: string) {
    const row = await this.prisma.category.findFirst({
      where: { id, active: true },
      select: {
        id: true,
        name: true,
        icon: true,
        imageUrl: true,
        tone: true,
        active: true,
        sortOrder: true,
        showOnHome: true,
      },
    });
    if (!row) throw apiError(404, "http: 404", "Not found");
    return this.toCategory(row);
  }

  async listBusinesses(cityId: string | undefined, page: PageQuery) {
    this.logCount("businesses");
    const where: Prisma.BusinessWhereInput = {
      status: "approved",
      ...(cityId ? { cityId } : {}),
    };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.business.count({ where }),
      this.prisma.business.findMany({
        where,
        include: BUSINESS_LIST_INCLUDE,
        orderBy: [{ rating: "desc" }, { reviewCount: "desc" }, { id: "asc" }],
        skip: page.offset,
        take: page.limit,
      }),
    ]);
    return {
      items: rows.map((row) => projectBusinessSummaryPrivacy(this.toSummary(row, this.publicDistanceKm(row)))),
      ...pageMeta(total, page, rows.length),
    };
  }

  async getBusinessDetail(id: string, session: SessionView) {
    const row = await this.prisma.business.findFirst({
      where: { id, status: "approved" },
      include: {
        ...BUSINESS_LIST_INCLUDE,
        gallery: { orderBy: { sortOrder: "asc" } },
        city: { select: { lat: true, lng: true, name: true } },
        neighborhood: { select: { lat: true, lng: true, name: true } },
      },
    });
    if (!row) throw apiError(404, "business:not_found", "Not found");
    return projectBusinessDetail(this.toDetail(row), session);
  }

  async listServices(businessId: string, page: PageQuery) {
    this.logCount("services");
    const business = await this.prisma.business.findFirst({
      where: { id: businessId, status: "approved" },
      select: { id: true },
    });
    if (!business) throw apiError(404, "business:not_found", "Not found");
    const where = { businessId, active: true };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.service.count({ where }),
      this.prisma.service.findMany({
        where,
        orderBy: [{ id: "asc" }],
        skip: page.offset,
        take: page.limit,
      }),
    ]);
    return {
      items: rows.map((row) => this.toService(row)),
      ...pageMeta(total, page, rows.length),
    };
  }

  async getService(id: string) {
    const row = await this.prisma.service.findFirst({
      where: { id, active: true, business: { status: "approved" } },
    });
    if (!row) throw apiError(404, "business:service_not_found", "Not found");
    return this.toService(row);
  }

  async listBusinessReviews(id: string) {
    // The current business page loads reviews even when detail is missing.
    // An empty list keeps that screen on its not-found state until B6.
    void id;
    return [];
  }

  async getHome(cityId: string, origin?: { lat: number; lng: number } | null) {
    this.logCount("home");
    const city = await this.prisma.city.findFirst({
      where: { id: cityId, active: true },
      select: { id: true, name: true },
    });
    if (!city) throw apiError(404, "http: 404", "Not found");

    const nearbyPage: PageQuery = { offset: 0, limit: HOME_NEARBY_LIMIT };
    const [categories, banner, ids] = await Promise.all([
      this.homeCategories(),
      this.prisma.homeBanner.findFirst({ where: { active: true } }),
      origin
        ? this.distancePageIds({
          cityId,
          sort: "distance",
          lat: origin.lat,
          lng: origin.lng,
          page: nearbyPage,
        }, [])
        : this.prisma.business.findMany({
          where: { status: "approved", cityId, category: { active: true } },
          select: { id: true },
          orderBy: [{ rating: "desc" }, { reviewCount: "desc" }, { id: "asc" }],
          take: HOME_NEARBY_LIMIT,
        }).then((rows) => rows.map((row) => row.id)),
    ]);

    const rows = ids.length
      ? await this.prisma.business.findMany({
        where: { id: { in: ids } },
        include: BUSINESS_LIST_INCLUDE,
      })
      : [];
    const byId = new Map(rows.map((row) => [row.id, row]));
    const nearbyBusinesses = ids.flatMap((id) => {
      const row = byId.get(id);
      if (!row) return [];
      return [projectBusinessSummaryPrivacy(this.toSummary(row, this.publicDistanceKm(row, origin)))];
    });

    return {
      city,
      hasUnreadNotifications: false,
      categories,
      promotion: banner
        ? {
          id: banner.id,
          discountPercent: banner.discountPercent,
          subtitle: banner.subtitle,
          imageUrl: banner.imageUrl,
        }
        : null,
      nearbyBusinesses,
    };
  }

  async search(filters: DiscoveryQuery) {
    this.logCount("discovery");
    const city = await this.prisma.city.findFirst({
      where: { id: filters.cityId, active: true },
      select: { id: true },
    });
    if (!city) throw apiError(404, "http: 404", "Not found");

    const amenities = (filters.amenities ?? []).filter((key) => AMENITY_KEYS.has(key));
    if ((filters.amenities ?? []).some((key) => !AMENITY_KEYS.has(key))) {
      throw apiError(400, "http: 400", "Invalid query");
    }
    if (filters.sort && !SORT_FIELDS.has(filters.sort)) {
      throw apiError(400, "http: 400", "Invalid sort");
    }

    const where = this.discoveryWhere(filters, amenities);
    const useDistance = filters.sort === "distance" && filters.lat != null && filters.lng != null;
    const [total, ids, categories, neighborhoods] = await Promise.all([
      this.prisma.business.count({ where }),
      useDistance
        ? this.distancePageIds(filters, amenities)
        : this.prisma.business.findMany({
          where,
          select: { id: true },
          orderBy: [{ rating: "desc" }, { reviewCount: "desc" }, { id: "asc" }],
          skip: filters.page.offset,
          take: filters.page.limit,
        }).then((rows) => rows.map((row) => row.id)),
      this.discoveryCategories(),
      this.prisma.neighborhood.findMany({
        where: { cityId: filters.cityId, active: true },
        select: { id: true, name: true, cityId: true, lat: true, lng: true, active: true },
        orderBy: [{ id: "asc" }],
      }),
    ]);

    const rows = ids.length
      ? await this.prisma.business.findMany({
        where: { id: { in: ids } },
        include: BUSINESS_LIST_INCLUDE,
      })
      : [];
    const byId = new Map(rows.map((row) => [row.id, row]));
    const businesses = ids.flatMap((id) => {
      const row = byId.get(id);
      if (!row) return [];
      const origin = useDistance ? { lat: filters.lat!, lng: filters.lng! } : null;
      return [projectBusinessSummaryPrivacy(this.toSummary(row, this.publicDistanceKm(row, origin)))];
    });

    return {
      categories,
      neighborhoods,
      businesses,
      ...pageMeta(total, filters.page, businesses.length),
    };
  }

  private discoveryWhere(filters: DiscoveryQuery, amenities: string[]): Prisma.BusinessWhereInput {
    const query = filters.query ? normalizePersianSearch(filters.query) : "";
    const mode = filters.mode;
    return {
      status: "approved",
      cityId: filters.cityId,
      ...(filters.neighborhoodId ? { neighborhoodId: filters.neighborhoodId } : {}),
      ...(filters.categoryId && filters.categoryId !== "all" ? { categoryId: filters.categoryId } : {}),
      ...(mode ? { mode } : {}),
      ...(filters.minRating != null ? { rating: { gte: filters.minRating } } : {}),
      ...(filters.minReviews != null ? { reviewCount: { gte: filters.minReviews } } : {}),
      ...(filters.verified ? { isVerified: true } : {}),
      ...(filters.open ? { isOpen: true } : {}),
      category: { active: true },
      ...(amenities.length
        ? { AND: amenities.map((amenityKey) => ({ amenities: { some: { amenityKey } } })) }
        : {}),
      ...(query ? { searchText: { contains: query } } : {}),
    };
  }

  private async distancePageIds(filters: DiscoveryQuery, amenities: string[]): Promise<string[]> {
    const lat = filters.lat!;
    const lng = filters.lng!;
    const query = filters.query ? normalizePersianSearch(filters.query) : "";
    const like = `%${query.replace(/[%_]/g, "\\$&")}%`;
    const amenitySql = amenities.length
      ? Prisma.sql`AND ${Prisma.join(
        amenities.map((key) => Prisma.sql`EXISTS (
          SELECT 1 FROM business_amenities a
          WHERE a.business_id = b.id AND a.amenity_key = ${key}
        )`),
        " AND ",
      )}`
      : Prisma.empty;
    const rows = await this.prisma.$queryRaw<Array<{ id: string }>>(Prisma.sql`
      SELECT b.id
      FROM businesses b
      INNER JOIN categories c ON c.id = b.category_id
      WHERE b.status = 'approved'
        AND b.city_id = ${filters.cityId}
        AND c.active = true
        ${filters.neighborhoodId ? Prisma.sql`AND b.neighborhood_id = ${filters.neighborhoodId}` : Prisma.empty}
        ${filters.categoryId && filters.categoryId !== "all" ? Prisma.sql`AND b.category_id = ${filters.categoryId}` : Prisma.empty}
        ${filters.mode ? Prisma.sql`AND b.mode = ${filters.mode}::"BusinessMode"` : Prisma.empty}
        ${filters.minRating != null ? Prisma.sql`AND b.rating >= ${filters.minRating}` : Prisma.empty}
        ${filters.minReviews != null ? Prisma.sql`AND b.review_count >= ${filters.minReviews}` : Prisma.empty}
        ${filters.verified ? Prisma.sql`AND b.is_verified = true` : Prisma.empty}
        ${filters.open ? Prisma.sql`AND b.is_open = true` : Prisma.empty}
        ${query ? Prisma.sql`AND b.search_text LIKE ${like} ESCAPE '\\'` : Prisma.empty}
        ${amenitySql}
      ORDER BY
        CASE WHEN (
          CASE WHEN b.mode = 'showcase' THEN b.lat ELSE b.map_lat END
        ) IS NULL OR (
          CASE WHEN b.mode = 'showcase' THEN b.lng ELSE b.map_lng END
        ) IS NULL THEN 1 ELSE 0 END ASC,
        (
          6371 * 2 * atan2(
            sqrt(
              power(sin(radians((CASE WHEN b.mode = 'showcase' THEN b.lat ELSE b.map_lat END) - ${lat}) / 2), 2)
              + cos(radians(${lat})) * cos(radians(CASE WHEN b.mode = 'showcase' THEN b.lat ELSE b.map_lat END))
              * power(sin(radians((CASE WHEN b.mode = 'showcase' THEN b.lng ELSE b.map_lng END) - ${lng}) / 2), 2)
            ),
            sqrt(1 - (
              power(sin(radians((CASE WHEN b.mode = 'showcase' THEN b.lat ELSE b.map_lat END) - ${lat}) / 2), 2)
              + cos(radians(${lat})) * cos(radians(CASE WHEN b.mode = 'showcase' THEN b.lat ELSE b.map_lat END))
              * power(sin(radians((CASE WHEN b.mode = 'showcase' THEN b.lng ELSE b.map_lng END) - ${lng}) / 2), 2)
            ))
          )
        ) ASC,
        b.id ASC
      LIMIT ${filters.page.limit} OFFSET ${filters.page.offset}
    `);
    return rows.map((row) => row.id);
  }

  private async homeCategories() {
    const rows = await this.prisma.category.findMany({
      where: { active: true, showOnHome: true },
      select: {
        id: true, name: true, icon: true, imageUrl: true, tone: true,
        active: true, sortOrder: true, showOnHome: true,
      },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    });
    return [ALL_CATEGORY, ...rows.map((row) => this.toCategory(row))];
  }

  private async discoveryCategories() {
    const rows = await this.prisma.category.findMany({
      where: { active: true },
      select: {
        id: true, name: true, icon: true, imageUrl: true, tone: true,
        active: true, sortOrder: true, showOnHome: true,
      },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    });
    return [ALL_CATEGORY, ...rows.map((row) => this.toCategory(row))];
  }

  private toCategory(row: Pick<Category, "id" | "name" | "icon" | "imageUrl" | "tone" | "active" | "sortOrder" | "showOnHome">) {
    return {
      id: row.id,
      name: row.name,
      icon: row.icon,
      ...(row.imageUrl ? { imageUrl: row.imageUrl } : {}),
      active: row.active,
      sortOrder: row.sortOrder,
      showOnHome: row.showOnHome,
      ...(row.tone ? { tone: row.tone } : {}),
    };
  }

  private toSummary(row: BusinessListRow, distanceKm: number): SummarySource {
    return {
      id: row.id,
      name: row.name,
      coverUrl: row.coverUrl,
      logoUrl: row.logoUrl,
      rating: Number(row.rating),
      reviewCount: row.reviewCount,
      distanceKm: Number(distanceKm.toFixed(1)),
      categoryId: row.categoryId,
      neighborhoodId: row.neighborhoodId,
      cityId: row.cityId,
      cityLat: row.city.lat,
      cityLng: row.city.lng,
      neighborhoodLat: row.neighborhood?.lat ?? null,
      neighborhoodLng: row.neighborhood?.lng ?? null,
      mode: row.mode,
      isVerified: row.isVerified,
      isOpen: row.isOpen,
      serviceNames: row.services.map((service) => service.name),
      amenities: row.amenities.map((item) => item.amenityKey),
      lat: row.lat,
      lng: row.lng,
      hasDetail: true,
    };
  }

  private publicDistanceKm(
    row: BusinessListRow,
    origin?: { lat: number; lng: number } | null,
  ): number {
    const point = publicDistanceCoordinates({
      mode: row.mode,
      lat: row.lat,
      lng: row.lng,
      cityId: row.cityId,
      neighborhoodId: row.neighborhoodId,
      cityLat: row.city.lat,
      cityLng: row.city.lng,
      neighborhoodLat: row.neighborhood?.lat ?? null,
      neighborhoodLng: row.neighborhood?.lng ?? null,
    });
    if (origin && point) return haversineKm(origin.lat, origin.lng, point.lat, point.lng);
    return row.distanceKm.toNumber();
  }

  private toDetail(row: BusinessListRow & { gallery: { url: string }[]; categoryLabel: string }): DetailSource {
    const publicAddress = publicAddressLabel(row.city.name ?? "", row.neighborhood?.name);
    return {
      id: row.id,
      ownerId: row.ownerId,
      name: row.name,
      logoUrl: row.logoUrl,
      category: row.categoryLabel,
      isVerified: row.isVerified,
      rating: Number(row.rating),
      reviewCount: row.reviewCount,
      address: row.address,
      publicAddress,
      distanceKm: row.distanceKm.toNumber(),
      isOpen: row.isOpen,
      gallery: {
        coverUrl: row.coverUrl,
        count: row.gallery.length,
        images: row.gallery.map((image) => image.url),
      },
      about: row.about,
      serviceCount: row.services.length,
      services: row.services.map((service) => this.toService(service)),
      amenities: row.amenities.map((item) => item.amenityKey),
      mode: row.mode,
      provinceId: row.provinceId,
      cityId: row.cityId,
      neighborhoodId: row.neighborhoodId,
      status: row.status,
      bookingHorizonDays: row.bookingHorizonDays,
      phone: row.phone,
      addressText: row.addressText,
      mapPin: row.mapPin,
      lat: row.lat,
      lng: row.lng,
      referralCode: row.referralCode,
    };
  }

  private toService(row: Service) {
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

  private logCount(endpoint: string): void {
    if (loadEnv().nodeEnv === "production") return;
    this.logger.log(`list ${endpoint}`);
  }
}

export function clampDiscoveryPage(offset: number | undefined, limit: number | undefined): PageQuery {
  return {
    offset: offset ?? 0,
    limit: Math.min(limit ?? DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE),
  };
}

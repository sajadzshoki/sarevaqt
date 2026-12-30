import { Controller, Get, Inject, Param, Query, Req } from "@nestjs/common";
import type { Request } from "express";
import { AuthService } from "../auth/auth.service.js";
import { readToken } from "../auth/auth.controller.js";
import { apiError } from "../http-error.js";
import { CatalogService, clampDiscoveryPage } from "./catalog.service.js";
import { parsePageQuery } from "./pagination.js";
import {
  asQuery,
  optionalQueryBoolean,
  optionalQueryList,
  optionalQueryNumber,
  optionalQueryString,
  requiredQueryString,
} from "./query.js";

@Controller()
export class CatalogController {
  constructor(
    @Inject(CatalogService) private readonly catalog: CatalogService,
    @Inject(AuthService) private readonly auth: AuthService,
  ) {}

  @Get("locations/provinces")
  listProvinces(@Query() raw: Record<string, unknown>) {
    asQuery(raw, []);
    return this.catalog.listProvinces();
  }

  @Get("locations/cities")
  listCities(@Query() raw: Record<string, unknown>) {
    asQuery(raw, []);
    return this.catalog.listCities();
  }

  @Get("locations/neighborhoods")
  listNeighborhoods(@Query() raw: Record<string, unknown>) {
    const query = asQuery(raw, ["cityId"]);
    return this.catalog.listNeighborhoods(requiredQueryString(query, "cityId"));
  }

  @Get("categories")
  listCategories(@Query() raw: Record<string, unknown>) {
    const query = asQuery(raw, ["offset", "limit"]);
    const page = parsePageQuery(query, true)!;
    return this.catalog.listCategories(page);
  }

  @Get("categories/:id")
  getCategory(@Param("id") id: string) {
    return this.catalog.getCategory(id);
  }

  @Get("businesses")
  listBusinesses(@Query() raw: Record<string, unknown>) {
    const query = asQuery(raw, ["cityId", "offset", "limit"]);
    const page = parsePageQuery(query, true)!;
    return this.catalog.listBusinesses(optionalQueryString(query, "cityId"), page);
  }

  @Get("businesses/:id/reviews")
  listBusinessReviews(@Param("id") id: string) {
    return this.catalog.listBusinessReviews(id);
  }

  @Get("businesses/:id")
  async getBusiness(@Param("id") id: string, @Req() req: Request) {
    const { session } = await this.auth.readSession(readToken(req));
    return this.catalog.getBusinessDetail(id, session);
  }

  @Get("businesses/:id/services")
  listBusinessServices(@Param("id") id: string, @Query() raw: Record<string, unknown>) {
    const query = asQuery(raw, ["offset", "limit"]);
    const page = parsePageQuery(query, true)!;
    return this.catalog.listServices(id, page);
  }

  @Get("services")
  listServices(@Query() raw: Record<string, unknown>) {
    const query = asQuery(raw, ["businessId", "offset", "limit"]);
    const page = parsePageQuery(query, true)!;
    return this.catalog.listServices(requiredQueryString(query, "businessId"), page);
  }

  @Get("services/:id")
  getService(@Param("id") id: string) {
    return this.catalog.getService(id);
  }

  @Get("home")
  getHome(@Query() raw: Record<string, unknown>) {
    const query = asQuery(raw, ["cityId", "lat", "lng"]);
    const cityId = requiredQueryString(query, "cityId");
    const lat = optionalQueryNumber(query, "lat");
    const lng = optionalQueryNumber(query, "lng");
    const origin = lat != null && lng != null ? { lat, lng } : null;
    return this.catalog.getHome(cityId, origin);
  }

  @Get("discovery")
  search(@Query() raw: Record<string, unknown>) {
    const query = asQuery(raw, [
      "cityId", "neighborhoodId", "query", "q", "categoryId", "mode", "onlineBooking",
      "minRating", "minReviews", "verified", "open", "amenities", "sort", "lat", "lng",
      "offset", "limit",
    ]);
    const modeRaw = optionalQueryString(query, "mode");
    const onlineBooking = optionalQueryBoolean(query, "onlineBooking");
    const mode = modeRaw === "booking" || modeRaw === "showcase"
      ? modeRaw
      : onlineBooking ? "booking" : undefined;
    if (modeRaw && modeRaw !== "booking" && modeRaw !== "showcase") {
      throw apiError(400, "http: 400", "Invalid query");
    }
    const sortRaw = optionalQueryString(query, "sort");
    const sort = sortRaw === "rating" || sortRaw === "distance" ? sortRaw : undefined;
    if (sortRaw && !sort) throw apiError(400, "http: 400", "Invalid sort");
    const offset = optionalQueryNumber(query, "offset");
    const limit = optionalQueryNumber(query, "limit");
    if (offset != null && (!Number.isInteger(offset) || offset < 0)) {
      throw apiError(400, "http: 400", "Invalid page");
    }
    if (limit != null && (!Number.isInteger(limit) || limit < 1)) {
      throw apiError(400, "http: 400", "Invalid page");
    }
    return this.catalog.search({
      cityId: requiredQueryString(query, "cityId"),
      neighborhoodId: optionalQueryString(query, "neighborhoodId"),
      query: optionalQueryString(query, "query") ?? optionalQueryString(query, "q"),
      categoryId: optionalQueryString(query, "categoryId"),
      mode,
      minRating: optionalQueryNumber(query, "minRating"),
      minReviews: optionalQueryNumber(query, "minReviews"),
      verified: optionalQueryBoolean(query, "verified"),
      open: optionalQueryBoolean(query, "open"),
      amenities: optionalQueryList(query, "amenities"),
      sort,
      lat: optionalQueryNumber(query, "lat"),
      lng: optionalQueryNumber(query, "lng"),
      page: clampDiscoveryPage(
        offset == null ? undefined : offset,
        limit == null ? undefined : limit,
      ),
    });
  }
}

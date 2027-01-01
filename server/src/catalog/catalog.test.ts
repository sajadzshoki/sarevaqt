import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "../app.module.js";
import { ApiExceptionFilter } from "../api-exception.filter.js";
import { seedDevUsers } from "../auth/dev-seed.js";
import { PrismaService } from "../prisma.service.js";
import { seedCatalog } from "./catalog-seed.js";
import { approximateBusinessPosition } from "./privacy.js";
import { seedReferenceData } from "./reference-seed.js";
import { haversineKm } from "./distance.js";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

describe("B3a catalog reads", () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    process.env.DATABASE_URL ??= "postgresql://sarevaqt:sarevaqt@127.0.0.1:5432/sarevaqt";
    process.env.REDIS_URL ??= "redis://127.0.0.1:6379";
    process.env.SESSION_SECRET ??= "test-secret";
    process.env.DEV_FIXED_OTP = "1";
    process.env.SEED_DEV_USERS = "1";
    process.env.NODE_ENV = "test";
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api");
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
    prisma = app.get(PrismaService);
    await seedDevUsers(prisma);
    await seedCatalog(prisma);
  });

  afterAll(async () => {
    await app.close();
  });

  it("paginates discovery with default 15 and max 50", async () => {
    const first = await request(app.getHttpServer()).get("/api/discovery?cityId=tehran");
    expect(first.status).toBe(200);
    expect(first.body.limit).toBe(15);
    expect(first.body.offset).toBe(0);
    expect(first.body.businesses.length).toBeLessThanOrEqual(15);
    expect(first.body.total).toBeGreaterThan(0);
    expect(first.body.hasMore).toBe(first.body.offset + first.body.businesses.length < first.body.total);

    const capped = await request(app.getHttpServer()).get("/api/discovery?cityId=shiraz&limit=80");
    expect(capped.status).toBe(200);
    expect(capped.body.limit).toBe(50);
    expect(capped.body.businesses.length).toBeLessThanOrEqual(50);

    const page = await request(app.getHttpServer()).get("/api/discovery?cityId=shiraz&offset=1&limit=2");
    expect(page.status).toBe(200);
    expect(page.body.offset).toBe(1);
    expect(page.body.limit).toBe(2);
    expect(page.body.businesses.length).toBeLessThanOrEqual(2);
    const ids = page.body.businesses.map((item: { id: string }) => item.id);
    const again = await request(app.getHttpServer()).get("/api/discovery?cityId=shiraz&offset=1&limit=2");
    expect(again.body.businesses.map((item: { id: string }) => item.id)).toEqual(ids);
  });

  it("filters discovery by city", async () => {
    const tehran = await request(app.getHttpServer()).get("/api/discovery?cityId=tehran&limit=50");
    const shiraz = await request(app.getHttpServer()).get("/api/discovery?cityId=shiraz&limit=50");
    expect(tehran.status).toBe(200);
    expect(shiraz.status).toBe(200);
    expect(tehran.body.businesses.every((item: { cityId: string }) => item.cityId === "tehran")).toBe(true);
    expect(shiraz.body.businesses.every((item: { cityId: string }) => item.cityId === "shiraz")).toBe(true);
    expect(tehran.body.businesses.some((item: { id: string }) => item.id === "aria-beauty")).toBe(true);
    expect(tehran.body.businesses.some((item: { id: string }) => item.id === "aria-shiraz")).toBe(false);
    expect(shiraz.body.businesses.some((item: { id: string }) => item.id === "aria-shiraz")).toBe(true);

    const homeTehran = await request(app.getHttpServer()).get("/api/home?cityId=tehran");
    const homeShiraz = await request(app.getHttpServer()).get("/api/home?cityId=shiraz");
    expect(homeTehran.body.city.id).toBe("tehran");
    expect(homeShiraz.body.city.id).toBe("shiraz");
    expect(homeTehran.body.nearbyBusinesses.every((item: { cityId: string }) => item.cityId === "tehran")).toBe(true);
    expect(homeShiraz.body.nearbyBusinesses.every((item: { cityId: string }) => item.cityId === "shiraz")).toBe(true);
  });

  it("hides phone and exact address on booking-mode public payloads", async () => {
    const discovery = await request(app.getHttpServer()).get("/api/discovery?cityId=tehran&limit=50");
    const aria = discovery.body.businesses.find((item: { id: string }) => item.id === "aria-beauty");
    const sport = discovery.body.businesses.find((item: { id: string }) => item.id === "sport-life");
    expect(aria).toBeTruthy();
    expect(aria).not.toHaveProperty("phone");
    expect(aria).not.toHaveProperty("addressText");
    expect(aria).not.toHaveProperty("mapPin");
    expect(aria).not.toHaveProperty("lat");
    expect(aria).not.toHaveProperty("lng");
    expect(aria.mapLat).toEqual(expect.any(Number));
    expect(aria.mapLng).toEqual(expect.any(Number));
    expect(sport.lat).toBe(35.7101);
    expect(sport.lng).toBe(51.4101);

    const detail = await request(app.getHttpServer()).get("/api/businesses/aria-beauty");
    expect(detail.status).toBe(200);
    expect(detail.body.contactVisibility).toBe("public");
    expect(detail.body).not.toHaveProperty("phone");
    expect(detail.body).not.toHaveProperty("addressText");
    expect(detail.body).not.toHaveProperty("mapPin");
    expect(detail.body).not.toHaveProperty("lat");
    expect(detail.body).not.toHaveProperty("lng");
    expect(detail.body.address).toMatch(/^تهران، /);
    expect(JSON.stringify(detail.body)).not.toContain("میدان انقلاب");
    expect(detail.body.services.length).toBeGreaterThan(0);
    expect(detail.body).not.toHaveProperty("ownerId");
    expect(detail.body).not.toHaveProperty("status");
    expect(detail.body).not.toHaveProperty("referralCode");

    const reviews = await request(app.getHttpServer()).get("/api/businesses/aria-beauty/reviews");
    expect(reviews.status).toBe(200);
    expect(reviews.body).toEqual([]);

    const showcase = await request(app.getHttpServer()).get("/api/businesses/sport-life");
    expect(showcase.status).toBe(200);
    expect(showcase.body.contactVisibility).toBe("full");
    expect(showcase.body.phone).toBe("02188776655");
    expect(showcase.body.addressText).toBeTruthy();
  });

  it("never lists or returns unapproved businesses", async () => {
    const pending = await prisma.business.findFirst({ where: { status: "pending" } });
    const suspended = await prisma.business.findFirst({ where: { status: "suspended" } });
    expect(pending).toBeTruthy();
    expect(suspended).toBeTruthy();

    const discovery = await request(app.getHttpServer())
      .get(`/api/discovery?cityId=${pending!.cityId}&limit=50`);
    const listed = discovery.body.businesses.map((item: { id: string }) => item.id);
    expect(listed).not.toContain(pending!.id);
    expect(listed).not.toContain(suspended!.id);

    const home = await request(app.getHttpServer()).get(`/api/home?cityId=${pending!.cityId}`);
    const nearby = home.body.nearbyBusinesses.map((item: { id: string }) => item.id);
    expect(nearby).not.toContain(pending!.id);

    const hidden = await request(app.getHttpServer()).get(`/api/businesses/${pending!.id}`);
    expect(hidden.status).toBe(404);
    expect(hidden.body.error.code).toBe("business:not_found");

    const list = await request(app.getHttpServer()).get("/api/businesses?limit=50");
    expect(list.body.items.every((item: { id: string }) => item.id !== pending!.id)).toBe(true);
  });

  it("keeps list query counts stable as page size grows", async () => {
    const endpoints = [
      "/api/discovery?cityId=tehran&limit=1",
      "/api/businesses?cityId=tehran&limit=1",
      "/api/categories?limit=1",
      "/api/services?businessId=aria-beauty&limit=1",
      "/api/home?cityId=tehran",
      "/api/locations/cities",
    ];
    const larger = [
      "/api/discovery?cityId=tehran&limit=15",
      "/api/businesses?cityId=tehran&limit=15",
      "/api/categories?limit=15",
      "/api/services?businessId=aria-beauty&limit=15",
      "/api/home?cityId=tehran",
      "/api/locations/cities",
    ];

    for (let index = 0; index < endpoints.length; index += 1) {
      prisma.startQueryCount();
      const small = await request(app.getHttpServer()).get(endpoints[index]!);
      const smallCount = prisma.stopQueryCount();
      expect(small.status).toBe(200);

      prisma.startQueryCount();
      const big = await request(app.getHttpServer()).get(larger[index]!);
      const bigCount = prisma.stopQueryCount();
      expect(big.status).toBe(200);
      expect(smallCount).toBeGreaterThan(0);
      expect(bigCount).toBe(smallCount);
      expect(bigCount).toBeLessThan(12);
    }
  });

  it("returns the same location catalog as the mock seed", async () => {
    const provinces = await request(app.getHttpServer()).get("/api/locations/provinces");
    const cities = await request(app.getHttpServer()).get("/api/locations/cities");
    const neighborhoods = await request(app.getHttpServer()).get("/api/locations/neighborhoods?cityId=tehran");
    expect(provinces.body.map((item: { id: string }) => item.id)).toEqual([
      "province-isfahan",
      "province-shiraz",
      "province-tehran",
    ]);
    expect(cities.body.map((item: { id: string }) => item.id).sort()).toEqual(["isfahan", "shiraz", "tehran"]);
    expect(neighborhoods.body.some((item: { id: string }) => item.id === "vanak")).toBe(true);
  });

  it("computes public booking distance from the approximate neighborhood point", async () => {
    const aria = await prisma.business.findUnique({ where: { id: "aria-beauty" } });
    expect(aria?.lat).toBe(35.7001);
    const city = await prisma.city.findUnique({ where: { id: "tehran" } });
    const neighborhood = await prisma.neighborhood.findUnique({ where: { id: "shariati" } });
    const approx = approximateBusinessPosition({
      cityId: "tehran",
      neighborhoodId: "shariati",
      cityLat: city?.lat,
      cityLng: city?.lng,
      neighborhoodLat: neighborhood?.lat,
      neighborhoodLng: neighborhood?.lng,
    });
    expect(approx).toBeTruthy();
    const origin = { lat: 35.7001, lng: 51.4001 };
    const expected = Number(haversineKm(origin.lat, origin.lng, approx!.mapLat, approx!.mapLng).toFixed(1));
    const exact = Number(haversineKm(origin.lat, origin.lng, aria!.lat!, aria!.lng!).toFixed(1));
    expect(expected).not.toBe(exact);

    const discovery = await request(app.getHttpServer())
      .get(`/api/discovery?cityId=tehran&sort=distance&lat=${origin.lat}&lng=${origin.lng}&limit=50`);
    const row = discovery.body.businesses.find((item: { id: string }) => item.id === "aria-beauty");
    expect(row.distanceKm).toBe(expected);

    const home = await request(app.getHttpServer())
      .get(`/api/home?cityId=tehran&lat=${origin.lat}&lng=${origin.lng}`);
    expect(home.body.nearbyBusinesses.length).toBeLessThanOrEqual(15);
    const nearby = home.body.nearbyBusinesses.find((item: { id: string }) => item.id === "aria-beauty");
    if (nearby) expect(nearby.distanceKm).toBe(expected);
  });

  it("normalizes Persian search text and matches Yeh/Kaf variants", async () => {
    const persian = await request(app.getHttpServer())
      .get(`/api/discovery?cityId=tehran&query=${encodeURIComponent("سالن زیبایی")}&limit=15`);
    const arabic = await request(app.getHttpServer())
      .get(`/api/discovery?cityId=tehran&query=${encodeURIComponent("سالن زيبايي")}&limit=15`);
    expect(persian.body.businesses.some((item: { id: string }) => item.id === "aria-beauty")).toBe(true);
    expect(arabic.body.businesses.map((item: { id: string }) => item.id))
      .toEqual(persian.body.businesses.map((item: { id: string }) => item.id));
  });

  it("seeds reference data from server/reference without reading frontend mocks", () => {
    const seedSource = readFileSync(
      path.resolve(path.dirname(fileURLToPath(import.meta.url)), "reference-seed.ts"),
      "utf8",
    );
    expect(seedSource).not.toMatch(/src\/mocks/);
    expect(seedSource).toMatch(/reference/);
  });

  it("re-runs the production reference seed without duplicating rows", async () => {
    const before = await prisma.province.count();
    await seedReferenceData(prisma);
    await seedReferenceData(prisma);
    expect(await prisma.province.count()).toBe(before);
    expect(await prisma.category.count()).toBeGreaterThan(0);
  });

  it("does not overwrite existing reference names or active flags", async () => {
    const original = await prisma.city.findUnique({ where: { id: "tehran" } });
    expect(original).toBeTruthy();
    await prisma.city.update({
      where: { id: "tehran" },
      data: { name: "تهران ویرایش‌شده", active: false },
    });
    try {
      await seedReferenceData(prisma);
      const city = await prisma.city.findUnique({ where: { id: "tehran" } });
      expect(city?.name).toBe("تهران ویرایش‌شده");
      expect(city?.active).toBe(false);
    } finally {
      await prisma.city.update({
        where: { id: "tehran" },
        data: { name: original!.name, active: original!.active },
      });
    }
  });

  it("keeps a city without coordinates usable", async () => {
    await prisma.province.create({ data: { id: "province-nocoord", name: "بدون مختصات", active: true } });
    await prisma.city.create({
      data: { id: "nocoord", provinceId: "province-nocoord", name: "شهر بدون مختصات", active: true },
    });
    try {
      const cities = await request(app.getHttpServer()).get("/api/locations/cities");
      expect(cities.status).toBe(200);
      expect(cities.body.some((item: { id: string; lat: number | null }) => item.id === "nocoord" && item.lat == null)).toBe(true);
      const discovery = await request(app.getHttpServer()).get("/api/discovery?cityId=nocoord&limit=15");
      expect(discovery.status).toBe(200);
      expect(discovery.body.businesses).toEqual([]);
      expect(approximateBusinessPosition({ cityId: "nocoord", neighborhoodId: null })).toBeNull();
    } finally {
      await prisma.city.delete({ where: { id: "nocoord" } });
      await prisma.province.delete({ where: { id: "province-nocoord" } });
    }
  });
});

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "../app.module.js";
import { ApiExceptionFilter } from "../api-exception.filter.js";
import { CSRF_HEADER } from "../cookies.js";
import { applyTrustProxy, csrfProtection } from "../http-security.js";
import { PrismaService } from "../prisma.service.js";
import { RedisService } from "../redis.service.js";
import { seedDevUsers } from "../auth/dev-seed.js";
import { seedCatalog } from "./catalog-seed.js";
import { seedReferenceData } from "./reference-seed.js";

const CREATE_BODY = {
  name: "سالن آزمون ب۳",
  category: "زیبایی و آرایش",
  address: "تهران، خیابان آزمایش",
  phone: "09121112233",
  provinceId: "province-tehran",
  cityId: "tehran",
  neighborhoodId: "tehran-central",
  mapPin: "تهران، خیابان آزمایش",
  addressText: "تهران، خیابان آزمایش",
  lat: 35.7,
  lng: 51.4,
  mode: "booking" as const,
};

async function csrf(agent: ReturnType<typeof request.agent>) {
  const health = await agent.get("/api/health");
  const cookie = health.headers["set-cookie"];
  const list = Array.isArray(cookie) ? cookie : cookie ? [cookie] : [];
  const csrfCookie = list.map((item) => item.split(";")[0]).find((item) => item.startsWith("csrf="));
  return csrfCookie?.slice("csrf=".length) ?? "";
}

async function loginPhone(app: INestApplication, phone: string) {
  const agent = request.agent(app.getHttpServer());
  const token = await csrf(agent);
  const requested = await agent.post("/api/auth/otp/request").set(CSRF_HEADER, token).send({ phone });
  const verified = await agent.post("/api/auth/otp/verify").set(CSRF_HEADER, token).send({
    requestId: requested.body.requestId,
    code: "1234",
  });
  if (verified.body.isNewUser) {
    await agent.post("/api/auth/onboarding").set(CSRF_HEADER, token).send({ phone, role: "customer" });
  }
  return { agent, token };
}

async function loginAdmin(app: INestApplication) {
  const agent = request.agent(app.getHttpServer());
  const token = await csrf(agent);
  const requested = await agent.post("/api/auth/otp/request").set(CSRF_HEADER, token).send({ phone: "09120000004" });
  await agent.post("/api/auth/admin/login").set(CSRF_HEADER, token).send({
    requestId: requested.body.requestId,
    phone: "09120000004",
    code: "1234",
    password: "admin-test",
  });
  return { agent, token };
}

describe("B3b-1 catalog writes", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let redis: RedisService;

  beforeAll(async () => {
    process.env.DATABASE_URL ??= "postgresql://sarevaqt:sarevaqt@127.0.0.1:5432/sarevaqt";
    process.env.REDIS_URL ??= "redis://127.0.0.1:6379";
    process.env.SESSION_SECRET ??= "test-secret";
    process.env.DEV_FIXED_OTP = "1";
    process.env.SEED_DEV_USERS = "1";
    process.env.NODE_ENV = "test";
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    applyTrustProxy(app, 0);
    app.setGlobalPrefix("api");
    app.useGlobalFilters(new ApiExceptionFilter());
    app.use(csrfProtection);
    await app.init();
    prisma = app.get(PrismaService);
    redis = app.get(RedisService);
    await seedReferenceData(prisma);
    await seedDevUsers(prisma);
    await seedCatalog(prisma);
  });

  afterAll(async () => {
    for (const phone of ["09121110011", "09121110021", "09121110022", "09121110031", "09121110041"]) {
      await resetPhone(phone);
    }
    await app.close();
  });

  beforeEach(async () => {
    await redis.client.flushdb();
  });

  async function resetPhone(phone: string) {
    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user) return;
    const business = await prisma.business.findUnique({ where: { ownerId: user.id } });
    if (business) {
      await prisma.auditLog.deleteMany({ where: { subjectId: business.id } });
      await prisma.service.deleteMany({ where: { businessId: business.id } });
      await prisma.businessAmenity.deleteMany({ where: { businessId: business.id } });
      await prisma.businessGalleryImage.deleteMany({ where: { businessId: business.id } });
      await prisma.user.update({ where: { id: user.id }, data: { businessId: null, role: "customer", businessMode: null } });
      await prisma.business.delete({ where: { id: business.id } });
    }
    await prisma.session.deleteMany({ where: { userId: user.id } });
    await prisma.user.delete({ where: { id: user.id } });
  }

  async function registerOwner(phone: string, name: string) {
    await resetPhone(phone);
    const session = await loginPhone(app, phone);
    const created = await session.agent.post("/api/businesses").set(CSRF_HEADER, session.token).send({
      ...CREATE_BODY,
      name,
      phone,
    });
    return { ...session, created };
  }

  it("creates a pending business from the session owner and ignores forbidden fields", async () => {
    const { agent, token, created } = await registerOwner("09121110011", "کسب نادیده");
    expect(created.status).toBe(201);
    expect(created.body.status).toBe("pending");
    expect(created.body.ownerId).toBeTruthy();
    expect(created.body.rating).toBe(0);
    expect(created.body.referralCode).toEqual(expect.any(String));

    const sneaky = await agent.post("/api/businesses").set(CSRF_HEADER, token).send({
      ...CREATE_BODY,
      name: "نباید ساخته شود",
      status: "approved",
      ownerId: "owner-aria",
      rating: 5,
      referralCode: "HACK1",
    });
    expect(sneaky.status).toBe(409);
    expect(sneaky.body.error.code).toBe("business:already_exists");

    const stored = await prisma.business.findUnique({ where: { id: created.body.id } });
    expect(stored?.status).toBe("pending");
    expect(stored?.ownerId).toBe(created.body.ownerId);
    expect(Number(stored?.rating)).toBe(0);
    expect(stored?.referralCode).not.toBe("HACK1");

    const me = await agent.get("/api/me");
    expect(me.body.role).toBe("business");
    expect(me.body.businessId).toBe(created.body.id);

    const publicHidden = await request(app.getHttpServer()).get(`/api/businesses/${created.body.id}`);
    expect(publicHidden.status).toBe(404);
  });

  it("refuses another owner and rejects invalid input", async () => {
    const ownerA = await registerOwner("09121110021", "مالک الف");
    const ownerB = await registerOwner("09121110022", "مالک ب");
    expect(ownerA.created.status).toBe(201);
    expect(ownerB.created.status).toBe(201);

    const stolen = await ownerB.agent
      .patch(`/api/businesses/${ownerA.created.body.id}/manage`)
      .set(CSRF_HEADER, ownerB.token)
      .send({ name: "دزدیده‌شده" });
    expect(stolen.status).toBe(403);
    expect(stolen.body.error.code).toBe("business:forbidden");

    const stolenService = await ownerB.agent
      .post(`/api/businesses/${ownerA.created.body.id}/manage/services`)
      .set(CSRF_HEADER, ownerB.token)
      .send({ name: "خدمت غیرمجاز", durationMinutes: 30, price: 100000 });
    expect(stolenService.status).toBe(403);

    const invalid = await ownerA.agent
      .patch(`/api/businesses/${ownerA.created.body.id}/manage`)
      .set(CSRF_HEADER, ownerA.token)
      .send({ name: "" });
    expect(invalid.status).toBe(400);

    const badPhone = await ownerA.agent
      .patch(`/api/businesses/${ownerA.created.body.id}/manage`)
      .set(CSRF_HEADER, ownerA.token)
      .send({ phone: "123" });
    expect(badPhone.status).toBe(400);
    expect(badPhone.body.error.code).toBe("business:invalid_phone");

    const forbiddenPatch = await ownerA.agent
      .patch(`/api/businesses/${ownerA.created.body.id}/manage`)
      .set(CSRF_HEADER, ownerA.token)
      .send({ status: "approved", ownerId: "owner-aria", rating: 4.9, referralCode: "ZZZZZ", name: "نام تازه" });
    expect(forbiddenPatch.status).toBe(200);
    expect(forbiddenPatch.body.status).toBe("pending");
    expect(forbiddenPatch.body.ownerId).toBe(ownerA.created.body.ownerId);
    expect(forbiddenPatch.body.rating).toBe(0);
    expect(forbiddenPatch.body.referralCode).toBe(ownerA.created.body.referralCode);
    expect(forbiddenPatch.body.name).toBe("نام تازه");

    const badMoney = await ownerA.agent
      .post(`/api/businesses/${ownerA.created.body.id}/manage/services`)
      .set(CSRF_HEADER, ownerA.token)
      .send({ name: "خدمت منفی", durationMinutes: 30, price: -1 });
    expect(badMoney.status).toBe(400);
    expect(badMoney.body.error.code).toBe("business:invalid_service");

    const aria = await loginPhone(app, "09120000002");
    const other = await aria.agent
      .patch(`/api/businesses/${ownerA.created.body.id}/manage`)
      .set(CSRF_HEADER, aria.token)
      .send({ name: "آریا نباید عوض کند" });
    expect(other.status).toBe(403);
  });

  it("lets a fully authenticated admin approve then hides a suspended business", async () => {
    const owner = await registerOwner("09121110031", "سالن تأیید");
    expect(owner.created.status).toBe(201);
    const businessId = owner.created.body.id as string;

    const customer = await loginPhone(app, "09120000001");
    const customerApprove = await customer.agent
      .patch(`/api/admin/businesses/${businessId}`)
      .set(CSRF_HEADER, customer.token)
      .send({ status: "approved" });
    expect(customerApprove.status).toBe(403);
    expect(customerApprove.body.error.code).toBe("admin:forbidden");

    const admin = await loginAdmin(app);
    const approved = await admin.agent
      .patch(`/api/admin/businesses/${businessId}`)
      .set(CSRF_HEADER, admin.token)
      .send({ status: "approved" });
    expect(approved.status).toBe(200);
    expect(approved.body.status).toBe("approved");

    const visible = await request(app.getHttpServer()).get(`/api/businesses/${businessId}`);
    expect(visible.status).toBe(200);
    expect(visible.body.name).toBe("سالن تأیید");
    expect(visible.body).not.toHaveProperty("ownerId");
    expect(visible.body).not.toHaveProperty("status");

    const search = await request(app.getHttpServer()).get("/api/discovery?cityId=tehran&query=" + encodeURIComponent("سالن تأیید") + "&limit=15");
    expect(search.body.businesses.some((item: { id: string }) => item.id === businessId)).toBe(true);

    const audit = await prisma.auditLog.findFirst({
      where: { subjectId: businessId, action: "business.approved" },
    });
    expect(audit).toBeTruthy();

    const suspended = await admin.agent
      .patch(`/api/admin/businesses/${businessId}`)
      .set(CSRF_HEADER, admin.token)
      .send({ status: "suspended" });
    expect(suspended.status).toBe(200);
    expect(suspended.body.status).toBe("suspended");

    const hidden = await request(app.getHttpServer()).get(`/api/businesses/${businessId}`);
    expect(hidden.status).toBe(404);
    const searchHidden = await request(app.getHttpServer()).get("/api/discovery?cityId=tehran&query=" + encodeURIComponent("سالن تأیید") + "&limit=15");
    expect(searchHidden.body.businesses.some((item: { id: string }) => item.id === businessId)).toBe(false);
  });

  it("creates, updates and disables a service and refreshes search text", async () => {
    const owner = await registerOwner("09121110041", "خدمات آزمون");
    const admin = await loginAdmin(app);
    await admin.agent
      .patch(`/api/admin/businesses/${owner.created.body.id}`)
      .set(CSRF_HEADER, admin.token)
      .send({ status: "approved" });

    const created = await owner.agent
      .post(`/api/businesses/${owner.created.body.id}/manage/services`)
      .set(CSRF_HEADER, owner.token)
      .send({ name: "کوتاهی ویژه", durationMinutes: 40, price: 250000, paymentMode: "none", active: true });
    expect(created.status).toBe(201);
    const service = created.body.services.find((item: { name: string }) => item.name === "کوتاهی ویژه");
    expect(service).toBeTruthy();

    const stored = await prisma.business.findUnique({ where: { id: owner.created.body.id } });
    expect(stored?.searchText).toContain("کوتاهی");

    const disabled = await owner.agent
      .patch(`/api/businesses/${owner.created.body.id}/manage/services/${service.id}`)
      .set(CSRF_HEADER, owner.token)
      .send({ name: "کوتاهی ویژه", durationMinutes: 40, price: 250000, active: false });
    expect(disabled.status).toBe(200);
    expect(disabled.body.services.find((item: { id: string }) => item.id === service.id).active).toBe(false);

    const publicServices = await request(app.getHttpServer()).get(`/api/businesses/${owner.created.body.id}/services`);
    expect(publicServices.body.items.some((item: { id: string }) => item.id === service.id)).toBe(false);
  });
});

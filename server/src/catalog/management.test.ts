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

async function loginAdmin(app: INestApplication, phone = "09120000004") {
  const agent = request.agent(app.getHttpServer());
  const token = await csrf(agent);
  const requested = await agent.post("/api/auth/otp/request").set(CSRF_HEADER, token).send({ phone });
  await agent.post("/api/auth/admin/login").set(CSRF_HEADER, token).send({
    requestId: requested.body.requestId,
    phone,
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
    for (const phone of [
      "09121110011", "09121110021", "09121110022", "09121110031", "09121110041",
      "09121110051", "09121110052", "09121110061", "09121110062", "09121110071", "09121110081",
      "09121110091", "09121110093",
    ]) {
      await resetPhone(phone);
    }
    await prisma.notification.deleteMany({ where: { recipientUserId: "admin-2" } });
    await prisma.adminAccount.deleteMany({ where: { userId: "admin-2" } });
    await prisma.session.deleteMany({ where: { userId: "admin-2" } });
    await prisma.user.deleteMany({ where: { id: "admin-2" } });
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
      await prisma.notification.deleteMany({ where: { businessId: business.id } });
      await prisma.businessCategoryChangeRequest.deleteMany({ where: { businessId: business.id } });
      const services = await prisma.service.findMany({ where: { businessId: business.id }, select: { id: true } });
      await prisma.auditLog.deleteMany({
        where: { OR: [{ subjectId: business.id }, { subjectId: { in: services.map((item) => item.id) } }] },
      });
      await prisma.service.deleteMany({ where: { businessId: business.id } });
      await prisma.businessAmenity.deleteMany({ where: { businessId: business.id } });
      await prisma.businessGalleryImage.deleteMany({ where: { businessId: business.id } });
      await prisma.user.update({ where: { id: user.id }, data: { businessId: null, role: "customer", businessMode: null } });
      await prisma.business.delete({ where: { id: business.id } });
    }
    await prisma.notification.deleteMany({ where: { recipientUserId: user.id } });
    await prisma.businessCategoryChangeRequest.deleteMany({ where: { OR: [{ requestedBy: user.id }, { reviewedBy: user.id }] } });
    await prisma.auditLog.deleteMany({ where: { actorId: user.id } });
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
    expect(disabled.body.serviceCount).toBe(0);

    const storedDisabled = await prisma.business.findUnique({ where: { id: owner.created.body.id } });
    expect(storedDisabled?.serviceCount).toBe(0);
    expect(storedDisabled?.searchText).not.toContain("کوتاهی");

    const publicServices = await request(app.getHttpServer()).get(`/api/businesses/${owner.created.body.id}/services`);
    expect(publicServices.body.items.some((item: { id: string }) => item.id === service.id)).toBe(false);
  });

  it("returns 409 when the same owner registers twice concurrently and rejects oversized services", async () => {
    await resetPhone("09121110051");
    const session = await loginPhone(app, "09121110051");
    const payload = { ...CREATE_BODY, name: "ثبت هم‌زمان", phone: "09121110051" };
    const [first, second] = await Promise.all([
      session.agent.post("/api/businesses").set(CSRF_HEADER, session.token).send(payload),
      session.agent.post("/api/businesses").set(CSRF_HEADER, session.token).send(payload),
    ]);
    const statuses = [first.status, second.status].sort();
    expect(statuses).toEqual([201, 409]);
    const conflict = first.status === 409 ? first : second;
    expect(conflict.body.error.code).toBe("business:already_exists");

    const owner = first.status === 201 ? { ...session, created: first } : { ...session, created: second };
    const tooLong = await owner.agent
      .post(`/api/businesses/${owner.created.body.id}/manage/services`)
      .set(CSRF_HEADER, owner.token)
      .send({ name: "مدت زیاد", durationMinutes: 1441, price: 1000 });
    expect(tooLong.status).toBe(400);
    const tooPricey = await owner.agent
      .post(`/api/businesses/${owner.created.body.id}/manage/services`)
      .set(CSRF_HEADER, owner.token)
      .send({ name: "قیمت زیاد", durationMinutes: 30, price: 1_000_000_001 });
    expect(tooPricey.status).toBe(400);
  });

  it("keeps public category unchanged while a category request is pending, then approves or rejects", async () => {
    const owner = await registerOwner("09121110061", "سالن دسته");
    const other = await registerOwner("09121110062", "مالک دیگر");
    const admin = await loginAdmin(app);
    const businessId = owner.created.body.id as string;
    await admin.agent.patch(`/api/admin/businesses/${businessId}`).set(CSRF_HEADER, admin.token).send({ status: "approved" });

    const categories = await prisma.category.findMany({ where: { active: true }, orderBy: { id: "asc" } });
    const current = categories.find((item) => item.name === "زیبایی و آرایش") ?? categories[0]!;
    const next = categories.find((item) => item.id !== current.id)!;
    const replacement = categories.find((item) => item.id !== current.id && item.id !== next.id) ?? next;

    const stolen = await other.agent
      .patch(`/api/businesses/${businessId}/manage`)
      .set(CSRF_HEADER, other.token)
      .send({ category: next.name });
    expect(stolen.status).toBe(403);

    const renamed = await owner.agent
      .patch(`/api/businesses/${businessId}/manage`)
      .set(CSRF_HEADER, owner.token)
      .send({ name: "سالن دسته تازه" });
    expect(renamed.status).toBe(200);
    expect(renamed.body.status).toBe("approved");
    expect(renamed.body.name).toBe("سالن دسته تازه");
    const nameAudit = await prisma.auditLog.findFirst({
      where: { subjectId: businessId, action: "business.updated" },
      orderBy: { createdAt: "desc" },
    });
    expect(nameAudit).toBeTruthy();

    const requested = await owner.agent
      .patch(`/api/businesses/${businessId}/manage`)
      .set(CSRF_HEADER, owner.token)
      .send({ category: next.name });
    expect(requested.status).toBe(200);
    expect(requested.body.status).toBe("approved");
    expect(requested.body.category).toBe(current.name);
    expect(requested.body.categoryChange).toMatchObject({ status: "pending", requestedCategory: next.name });

    const publicPending = await request(app.getHttpServer()).get(`/api/businesses/${businessId}`);
    expect(publicPending.status).toBe(200);
    expect(publicPending.body.category).toBe(current.name);
    expect(publicPending.body.name).toBe("سالن دسته تازه");
    expect(publicPending.body).not.toHaveProperty("categoryChange");

    const notes = await admin.agent.get("/api/admin/notifications");
    expect(notes.status).toBe(200);
    const note = notes.body.find((item: { kind: string; businessId: string }) =>
      item.kind === "business.category_change_requested" && item.businessId === businessId);
    expect(note).toMatchObject({ read: false, categoryChangeStatus: "pending" });

    const replaced = await owner.agent
      .patch(`/api/businesses/${businessId}/manage`)
      .set(CSRF_HEADER, owner.token)
      .send({ category: replacement.name });
    expect(replaced.body.category).toBe(current.name);
    expect(replaced.body.categoryChange).toMatchObject({ status: "pending", requestedCategory: replacement.name });
    const pendingRows = await prisma.businessCategoryChangeRequest.findMany({ where: { businessId, status: "pending" } });
    expect(pendingRows).toHaveLength(1);
    expect(pendingRows[0]?.toCategoryLabel).toBe(replacement.name);

    const missingReason = await admin.agent
      .post(`/api/admin/category-changes/${pendingRows[0]!.id}/reject`)
      .set(CSRF_HEADER, admin.token)
      .send({ reason: "" });
    expect(missingReason.status).toBe(400);

    const rejected = await admin.agent
      .post(`/api/admin/category-changes/${pendingRows[0]!.id}/reject`)
      .set(CSRF_HEADER, admin.token)
      .send({ reason: "دسته‌بندی با مجوز همخوان نیست." });
    expect(rejected.status).toBe(201);
    expect(rejected.body.category).toBe(current.name);
    const ownerRejected = await owner.agent.get(`/api/businesses/${businessId}/manage`);
    expect(ownerRejected.body.categoryChange).toMatchObject({
      status: "rejected",
      requestedCategory: replacement.name,
      rejectionReason: "دسته‌بندی با مجوز همخوان نیست.",
    });
    const publicRejected = await request(app.getHttpServer()).get(`/api/businesses/${businessId}`);
    expect(publicRejected.body.category).toBe(current.name);

    const again = await owner.agent
      .patch(`/api/businesses/${businessId}/manage`)
      .set(CSRF_HEADER, owner.token)
      .send({ category: next.name });
    const approveId = again.body.categoryChange.id as string;
    const approved = await admin.agent
      .post(`/api/admin/category-changes/${approveId}/approve`)
      .set(CSRF_HEADER, admin.token)
      .send({});
    expect(approved.status).toBe(201);
    expect(approved.body.category).toBe(next.name);
    const publicApproved = await request(app.getHttpServer()).get(`/api/businesses/${businessId}`);
    expect(publicApproved.body.category).toBe(next.name);
  });

  it("returns 409 when approve or reject races a request that is no longer pending", async () => {
    const owner = await registerOwner("09121110081", "سالن رقابت دسته");
    const admin = await loginAdmin(app);
    const businessId = owner.created.body.id as string;
    await admin.agent.patch(`/api/admin/businesses/${businessId}`).set(CSRF_HEADER, admin.token).send({ status: "approved" });

    const categories = await prisma.category.findMany({ where: { active: true }, orderBy: { id: "asc" } });
    const current = categories.find((item) => item.name === "زیبایی و آرایش") ?? categories[0]!;
    const next = categories.find((item) => item.id !== current.id)!;
    const requested = await owner.agent
      .patch(`/api/businesses/${businessId}/manage`)
      .set(CSRF_HEADER, owner.token)
      .send({ category: next.name });
    const requestId = requested.body.categoryChange.id as string;

    const [first, second] = await Promise.all([
      admin.agent.post(`/api/admin/category-changes/${requestId}/approve`).set(CSRF_HEADER, admin.token).send({}),
      admin.agent.post(`/api/admin/category-changes/${requestId}/approve`).set(CSRF_HEADER, admin.token).send({}),
    ]);
    expect([first.status, second.status].sort()).toEqual([201, 409]);
    const conflict = first.status === 409 ? first : second;
    expect(conflict.body.error.code).toBe("admin:category_change_not_pending");

    const lateReject = await admin.agent
      .post(`/api/admin/category-changes/${requestId}/reject`)
      .set(CSRF_HEADER, admin.token)
      .send({ reason: "دیگر در انتظار نیست." });
    expect(lateReject.status).toBe(409);
    expect(lateReject.body.error.code).toBe("admin:category_change_not_pending");
    const stored = await prisma.business.findUnique({ where: { id: businessId } });
    expect(stored?.categoryLabel).toBe(next.name);
  });

  it("hides a street-level address from anonymous booking-mode public detail", async () => {
    const street = "تهران، کوچه محرمانه ۴۲، پلاک ۹";
    const owner = await registerOwner("09121110091", "سالن آدرس مخفی");
    const admin = await loginAdmin(app);
    const businessId = owner.created.body.id as string;
    await owner.agent
      .patch(`/api/businesses/${businessId}/manage`)
      .set(CSRF_HEADER, owner.token)
      .send({ address: street, addressText: street, mapPin: street });
    await admin.agent.patch(`/api/admin/businesses/${businessId}`).set(CSRF_HEADER, admin.token).send({ status: "approved" });

    const publicDetail = await request(app.getHttpServer()).get(`/api/businesses/${businessId}`);
    expect(publicDetail.status).toBe(200);
    expect(publicDetail.body.contactVisibility).toBe("public");
    expect(publicDetail.body.address).toBe("تهران، مرکزی");
    expect(publicDetail.body).not.toHaveProperty("addressText");
    expect(publicDetail.body).not.toHaveProperty("mapPin");
    expect(publicDetail.body).not.toHaveProperty("lat");
    expect(publicDetail.body).not.toHaveProperty("lng");
    expect(JSON.stringify(publicDetail.body)).not.toContain(street);
    expect(JSON.stringify(publicDetail.body)).not.toContain("کوچه محرمانه");

    const manage = await owner.agent.get(`/api/businesses/${businessId}/manage`);
    expect(manage.status).toBe(200);
    expect(manage.body.address).toBe(street);
    expect(manage.body.addressText).toBe(street);
    expect(manage.body.mapPin).toBe(street);
    expect(manage.body.lat).toBe(35.7);
    expect(manage.body.lng).toBe(51.4);

    const ownerPublic = await owner.agent.get(`/api/businesses/${businessId}`);
    expect(ownerPublic.body.addressText).toBe(street);
    expect(ownerPublic.body.mapPin).toBe(street);
    const adminPublic = await admin.agent.get(`/api/businesses/${businessId}`);
    expect(adminPublic.body.addressText).toBe(street);
    expect(adminPublic.body.lat).toBe(35.7);
  });

  it("hides booking-mode contact from an OTP-only admin and shows it after dual-factor login", async () => {
    const anonymous = await request(app.getHttpServer()).get("/api/businesses/aria-beauty");
    expect(anonymous.status).toBe(200);
    expect(anonymous.body.contactVisibility).toBe("public");
    expect(anonymous.body).not.toHaveProperty("phone");
    expect(anonymous.body).not.toHaveProperty("addressText");
    expect(anonymous.body).not.toHaveProperty("mapPin");
    expect(anonymous.body).not.toHaveProperty("lat");
    expect(anonymous.body).not.toHaveProperty("lng");
    expect(anonymous.body).not.toHaveProperty("ownerId");
    expect(anonymous.body).not.toHaveProperty("status");
    expect(anonymous.body).not.toHaveProperty("referralCode");

    const otpAdmin = await loginPhone(app, "09120000004");
    const me = await otpAdmin.agent.get("/api/me");
    expect(me.status).toBe(200);
    expect(me.body.role).toBe("admin");
    expect(me.body.adminAuthenticated).toBe(false);

    const otpDetail = await otpAdmin.agent.get("/api/businesses/aria-beauty");
    expect(otpDetail.status).toBe(200);
    expect(otpDetail.body.contactVisibility).toBe("public");
    expect(otpDetail.body.address).toBe(anonymous.body.address);
    expect(otpDetail.body).not.toHaveProperty("phone");
    expect(otpDetail.body).not.toHaveProperty("addressText");
    expect(otpDetail.body).not.toHaveProperty("mapPin");
    expect(otpDetail.body).not.toHaveProperty("lat");
    expect(otpDetail.body).not.toHaveProperty("lng");
    expect(otpDetail.body).not.toHaveProperty("ownerId");
    expect(otpDetail.body).not.toHaveProperty("status");
    expect(otpDetail.body).not.toHaveProperty("referralCode");
    expect(JSON.stringify(otpDetail.body)).not.toContain("میدان انقلاب");

    const notes = await otpAdmin.agent.get("/api/admin/notifications");
    expect(notes.status).toBe(403);
    const manage = await otpAdmin.agent.get("/api/businesses/aria-beauty/manage");
    expect(manage.status).toBe(403);

    const admin = await loginAdmin(app);
    const adminMe = await admin.agent.get("/api/me");
    expect(adminMe.body.adminAuthenticated).toBe(true);
    const adminDetail = await admin.agent.get("/api/businesses/aria-beauty");
    expect(adminDetail.status).toBe(200);
    expect(adminDetail.body.contactVisibility).toBe("full");
    expect(adminDetail.body.addressText).toBe("تهران، میدان انقلاب");
    expect(adminDetail.body.phone).toBeTruthy();
    expect(adminDetail.body.mapPin).toBeTruthy();
    expect(adminDetail.body.lat).toEqual(expect.any(Number));
    expect(adminDetail.body.lng).toEqual(expect.any(Number));
    expect(adminDetail.body.ownerId).toBeTruthy();
    expect(adminDetail.body.status).toBe("approved");
    expect(adminDetail.body.referralCode).toBeTruthy();
  });

  it("lets same-business staff see the exact public address and still hides manage documents", async () => {
    const staff = await loginPhone(app, "09120000003");
    const me = await staff.agent.get("/api/me");
    expect(me.body.role).toBe("staff");
    expect(me.body.businessId).toBe("aria-beauty");

    const detail = await staff.agent.get("/api/businesses/aria-beauty");
    expect(detail.status).toBe(200);
    expect(detail.body.contactVisibility).toBe("full");
    expect(detail.body.addressText).toBe("تهران، میدان انقلاب");
    expect(detail.body.phone).toBeTruthy();
    expect(detail.body.mapPin).toBeTruthy();
    expect(detail.body.lat).toEqual(expect.any(Number));
    expect(detail.body.lng).toEqual(expect.any(Number));

    const manage = await staff.agent.get("/api/businesses/aria-beauty/manage");
    expect(manage.status).toBe(200);
    expect(manage.body).not.toHaveProperty("documents");
  });

  it("lists and marks only the authenticated admin's notifications", async () => {
    const seedAdmin = await prisma.user.findUnique({ where: { id: "admin-1" } });
    expect(seedAdmin?.passwordHash).toBeTruthy();
    await prisma.user.upsert({
      where: { id: "admin-2" },
      update: { phone: "09121110092", role: "admin", passwordHash: seedAdmin!.passwordHash, active: true },
      create: {
        id: "admin-2",
        phone: "09121110092",
        name: "مدیر دوم",
        role: "admin",
        citySelected: true,
        referralCode: "ADM23",
        passwordHash: seedAdmin!.passwordHash,
      },
    });
    await prisma.adminAccount.upsert({
      where: { userId: "admin-2" },
      update: { active: true },
      create: { userId: "admin-2", active: true, permissions: {} },
    });

    const owner = await registerOwner("09121110093", "سالن اعلان جدا");
    const adminA = await loginAdmin(app);
    const adminB = await loginAdmin(app, "09121110092");
    const businessId = owner.created.body.id as string;
    await adminA.agent.patch(`/api/admin/businesses/${businessId}`).set(CSRF_HEADER, adminA.token).send({ status: "approved" });
    const categories = await prisma.category.findMany({ where: { active: true }, orderBy: { id: "asc" } });
    const current = categories.find((item) => item.name === "زیبایی و آرایش") ?? categories[0]!;
    const next = categories.find((item) => item.id !== current.id)!;
    await owner.agent
      .patch(`/api/businesses/${businessId}/manage`)
      .set(CSRF_HEADER, owner.token)
      .send({ category: next.name });

    const listA = await adminA.agent.get("/api/admin/notifications");
    const listB = await adminB.agent.get("/api/admin/notifications");
    expect(listA.status).toBe(200);
    expect(listB.status).toBe(200);
    const noteA = listA.body.find((item: { businessId: string; recipientUserId: string }) =>
      item.businessId === businessId && item.recipientUserId === "admin-1");
    const noteB = listB.body.find((item: { businessId: string; recipientUserId: string }) =>
      item.businessId === businessId && item.recipientUserId === "admin-2");
    expect(noteA).toBeTruthy();
    expect(noteB).toBeTruthy();
    expect(listA.body.every((item: { recipientUserId: string }) => item.recipientUserId === "admin-1")).toBe(true);
    expect(listB.body.every((item: { recipientUserId: string }) => item.recipientUserId === "admin-2")).toBe(true);
    expect(listA.body.some((item: { id: string }) => item.id === noteB.id)).toBe(false);
    expect(listB.body.some((item: { id: string }) => item.id === noteA.id)).toBe(false);

    const stolen = await adminA.agent
      .patch(`/api/admin/notifications/${noteB.id}`)
      .set(CSRF_HEADER, adminA.token)
      .send({});
    expect(stolen.status).toBe(404);
    const stillUnread = await prisma.notification.findUnique({ where: { id: noteB.id } });
    expect(stillUnread?.read).toBe(false);

    const own = await adminB.agent
      .patch(`/api/admin/notifications/${noteB.id}`)
      .set(CSRF_HEADER, adminB.token)
      .send({});
    expect(own.status).toBe(200);
    expect(own.body.read).toBe(true);
  });
});

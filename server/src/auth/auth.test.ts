import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import { hash } from "@node-rs/argon2";
import request from "supertest";
import { AppModule } from "../app.module.js";
import { ApiExceptionFilter } from "../api-exception.filter.js";
import { CSRF_HEADER } from "../cookies.js";
import { applyTrustProxy, csrfProtection } from "../http-security.js";
import { PrismaService } from "../prisma.service.js";
import { RedisService } from "../redis.service.js";
import { seedDevUsers } from "./dev-seed.js";

async function csrf(agent: ReturnType<typeof request.agent>) {
  const health = await agent.get("/api/health");
  const cookie = health.headers["set-cookie"];
  const list = Array.isArray(cookie) ? cookie : cookie ? [cookie] : [];
  const csrfCookie = list.map((item) => item.split(";")[0]).find((item) => item.startsWith("csrf="));
  return csrfCookie?.slice("csrf=".length) ?? "";
}

function cookieHeader(response: request.Response, name: string): string | undefined {
  const cookie = response.headers["set-cookie"];
  const list = Array.isArray(cookie) ? cookie : cookie ? [cookie] : [];
  return list.find((item) => item.startsWith(`${name}=`));
}

async function loginCustomer(app: INestApplication, phone: string) {
  const agent = request.agent(app.getHttpServer());
  const token = await csrf(agent);
  const requested = await agent.post("/api/auth/otp/request").set(CSRF_HEADER, token).send({ phone });
  const verified = await agent.post("/api/auth/otp/verify").set(CSRF_HEADER, token).send({
    requestId: requested.body.requestId,
    code: "1234",
  });
  return { agent, token, verified };
}

describe("B2 auth", () => {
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
    await seedDevUsers(prisma);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await redis.ping();
    await redis.client.flushdb();
  });

  it("rejects a wrong OTP", async () => {
    const agent = request.agent(app.getHttpServer());
    const token = await csrf(agent);
    const requested = await agent.post("/api/auth/otp/request").set(CSRF_HEADER, token).send({ phone: "09121110001" });
    expect(requested.status).toBe(201);
    const verified = await agent.post("/api/auth/otp/verify").set(CSRF_HEADER, token).send({
      requestId: requested.body.requestId,
      code: "0000",
    });
    expect(verified.status).toBe(401);
    expect(verified.body.error.code).toBe("auth: invalid_otp");
  });

  it("rejects an expired OTP", async () => {
    const agent = request.agent(app.getHttpServer());
    const token = await csrf(agent);
    const requested = await agent.post("/api/auth/otp/request").set(CSRF_HEADER, token).send({ phone: "09121110002" });
    await prisma.otpChallenge.update({
      where: { id: requested.body.requestId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    const verified = await agent.post("/api/auth/otp/verify").set(CSRF_HEADER, token).send({
      requestId: requested.body.requestId,
      code: "1234",
    });
    expect(verified.status).toBe(401);
    expect(verified.body.error.code).toBe("auth: invalid_otp");
  });

  it("rejects a reused OTP", async () => {
    const agent = request.agent(app.getHttpServer());
    const token = await csrf(agent);
    const requested = await agent.post("/api/auth/otp/request").set(CSRF_HEADER, token).send({ phone: "09120000001" });
    const first = await agent.post("/api/auth/otp/verify").set(CSRF_HEADER, token).send({
      requestId: requested.body.requestId,
      code: "1234",
    });
    expect(first.status).toBe(201);
    const second = await agent.post("/api/auth/otp/verify").set(CSRF_HEADER, token).send({
      requestId: requested.body.requestId,
      code: "1234",
    });
    expect(second.status).toBe(401);
    expect(second.body.error.code).toBe("auth: invalid_otp");
  });

  it("locks a challenge after five wrong attempts", async () => {
    const agent = request.agent(app.getHttpServer());
    const token = await csrf(agent);
    const requested = await agent.post("/api/auth/otp/request").set(CSRF_HEADER, token).send({ phone: "09121110003" });
    for (let i = 0; i < 5; i += 1) {
      const attempt = await agent.post("/api/auth/otp/verify").set(CSRF_HEADER, token).send({
        requestId: requested.body.requestId,
        code: "0000",
      });
      expect(attempt.body.error.code).toBe("auth: invalid_otp");
    }
    const locked = await agent.post("/api/auth/otp/verify").set(CSRF_HEADER, token).send({
      requestId: requested.body.requestId,
      code: "1234",
    });
    expect(locked.status).toBe(401);
    expect(locked.body.error.code).toBe("auth: invalid_otp");
  });

  it("invalidates earlier OTP codes when a new one is issued", async () => {
    const agent = request.agent(app.getHttpServer());
    const token = await csrf(agent);
    const first = await agent.post("/api/auth/otp/request").set(CSRF_HEADER, token).send({ phone: "09121110005" });
    const second = await agent.post("/api/auth/otp/request").set(CSRF_HEADER, token).send({ phone: "09121110005" });
    expect(second.status).toBe(201);
    const stale = await agent.post("/api/auth/otp/verify").set(CSRF_HEADER, token).send({
      requestId: first.body.requestId,
      code: "1234",
    });
    expect(stale.status).toBe(401);
    expect(stale.body.error.code).toBe("auth: invalid_otp");
    const fresh = await agent.post("/api/auth/otp/verify").set(CSRF_HEADER, token).send({
      requestId: second.body.requestId,
      code: "1234",
    });
    expect(fresh.status).toBe(201);
  });

  it("counts an OTP attempt before comparing the code", async () => {
    const agent = request.agent(app.getHttpServer());
    const token = await csrf(agent);
    const requested = await agent.post("/api/auth/otp/request").set(CSRF_HEADER, token).send({ phone: "09121110006" });
    await agent.post("/api/auth/otp/verify").set(CSRF_HEADER, token).send({
      requestId: requested.body.requestId,
      code: "0000",
    });
    const challenge = await prisma.otpChallenge.findUnique({ where: { id: requested.body.requestId } });
    expect(challenge?.attemptCount).toBe(1);
  });

  it("rate-limits OTP requests for one phone", async () => {
    const agent = request.agent(app.getHttpServer());
    const token = await csrf(agent);
    let lastStatus = 0;
    for (let i = 0; i < 6; i += 1) {
      const response = await agent.post("/api/auth/otp/request").set(CSRF_HEADER, token).send({ phone: "09121110004" });
      lastStatus = response.status;
    }
    expect(lastStatus).toBe(429);
  });

  it("ignores a spoofed X-Forwarded-For when trust proxy is off", async () => {
    const agent = request.agent(app.getHttpServer());
    const token = await csrf(agent);
    let lastStatus = 0;
    for (let i = 0; i < 21; i += 1) {
      const response = await agent
        .post("/api/auth/otp/request")
        .set(CSRF_HEADER, token)
        .set("X-Forwarded-For", `203.0.113.${i + 1}`)
        .send({ phone: `0912112${String(1000 + i).slice(-4)}` });
      lastStatus = response.status;
    }
    expect(lastStatus).toBe(429);
  });

  it("uses X-Forwarded-For for the OTP IP limit only when TRUST_PROXY hops are set", async () => {
    applyTrustProxy(app, 1);
    try {
      const agent = request.agent(app.getHttpServer());
      const token = await csrf(agent);
      let lastStatus = 0;
      for (let i = 0; i < 21; i += 1) {
        const response = await agent
          .post("/api/auth/otp/request")
          .set(CSRF_HEADER, token)
          .set("X-Forwarded-For", `198.51.100.${i + 1}`)
          .send({ phone: `0912114${String(1000 + i).slice(-4)}` });
        lastStatus = response.status;
      }
      expect(lastStatus).toBe(201);
    } finally {
      applyTrustProxy(app, 0);
    }
  });

  it("counts only failed password attempts and resets after success", async () => {
    await prisma.user.update({
      where: { id: "customer-ali" },
      data: { passwordHash: await hash("correct-horse") },
    });
    const agent = request.agent(app.getHttpServer());
    const token = await csrf(agent);
    for (let i = 0; i < 4; i += 1) {
      const failed = await agent.post("/api/auth/password/login").set(CSRF_HEADER, token).send({
        phone: "09120000001",
        password: "wrong-password",
      });
      expect(failed.status).toBe(401);
    }
    const ok = await agent.post("/api/auth/password/login").set(CSRF_HEADER, token).send({
      phone: "09120000001",
      password: "correct-horse",
    });
    expect(ok.status).toBe(201);
    for (let i = 0; i < 4; i += 1) {
      const failed = await agent.post("/api/auth/password/login").set(CSRF_HEADER, token).send({
        phone: "09120000001",
        password: "wrong-password",
      });
      expect(failed.status).toBe(401);
    }
    const locked = await agent.post("/api/auth/password/login").set(CSRF_HEADER, token).send({
      phone: "09120000001",
      password: "wrong-password",
    });
    expect(locked.status).toBe(401);
    const afterLimit = await agent.post("/api/auth/password/login").set(CSRF_HEADER, token).send({
      phone: "09120000001",
      password: "correct-horse",
    });
    expect(afterLimit.status).toBe(429);
  });

  it("does not let parallel password attempts bypass the failure limit", async () => {
    await prisma.user.update({
      where: { id: "customer-ali" },
      data: { passwordHash: await hash("correct-horse") },
    });
    const responses = await Promise.all(
      Array.from({ length: 8 }, () =>
        request(app.getHttpServer()).post("/api/auth/password/login").send({
          phone: "09120000001",
          password: "wrong-password",
        }),
      ),
    );
    const unauthorized = responses.filter((item) => item.status === 401).length;
    const limited = responses.filter((item) => item.status === 429).length;
    expect(unauthorized).toBe(5);
    expect(limited).toBe(3);
    expect(responses.every((item) => item.status === 401 || item.status === 429)).toBe(true);
  });

  it("rate-limits password login by IP across phones", async () => {
    const agent = request.agent(app.getHttpServer());
    let lastStatus = 0;
    for (let i = 0; i < 21; i += 1) {
      const response = await agent.post("/api/auth/password/login").send({
        phone: `0912113${String(1000 + i).slice(-4)}`,
        password: "wrong-password",
      });
      lastStatus = response.status;
    }
    expect(lastStatus).toBe(429);
  });

  it("rate-limits currentPassword checks", async () => {
    await prisma.user.update({
      where: { id: "owner-aria" },
      data: { passwordHash: await hash("owner-secret") },
    });
    const { agent, token } = await loginCustomer(app, "09120000002");
    const otp = await agent.post("/api/auth/password/otp").set(CSRF_HEADER, token).send({ phone: "09120000002" });
    for (let i = 0; i < 5; i += 1) {
      const failed = await agent.post("/api/auth/password").set(CSRF_HEADER, token).send({
        phone: "09120000002",
        requestId: otp.body.requestId,
        code: "1234",
        password: "new-secret-1",
        currentPassword: "wrong-password",
      });
      expect(failed.status).toBe(401);
    }
    const locked = await agent.post("/api/auth/password").set(CSRF_HEADER, token).send({
      phone: "09120000002",
      requestId: otp.body.requestId,
      code: "1234",
      password: "new-secret-1",
      currentPassword: "owner-secret",
    });
    expect(locked.status).toBe(429);
  });

  it("expires a verified-phone guest session in 15 minutes", async () => {
    const before = Date.now();
    const agent = request.agent(app.getHttpServer());
    const token = await csrf(agent);
    const requested = await agent.post("/api/auth/otp/request").set(CSRF_HEADER, token).send({ phone: "09121110007" });
    const verified = await agent.post("/api/auth/otp/verify").set(CSRF_HEADER, token).send({
      requestId: requested.body.requestId,
      code: "1234",
    });
    expect(verified.status).toBe(201);
    expect(verified.body.isNewUser).toBe(true);
    const after = Date.now();
    const session = await prisma.session.findFirst({
      where: { verifiedPhone: "09121110007", revokedAt: null },
      orderBy: { createdAt: "desc" },
    });
    expect(session).toBeTruthy();
    expect(session!.expiresAt.getTime()).toBeGreaterThan(before + 14 * 60 * 1000);
    expect(session!.expiresAt.getTime()).toBeLessThanOrEqual(after + 15 * 60 * 1000);
  });

  it("revokes other sessions when the password changes", async () => {
    await prisma.user.update({
      where: { id: "staff-aria" },
      data: { passwordHash: await hash("staff-secret") },
    });
    const first = await loginCustomer(app, "09120000003");
    const second = await loginCustomer(app, "09120000003");
    const otp = await first.agent.post("/api/auth/password/otp").set(CSRF_HEADER, first.token).send({ phone: "09120000003" });
    const changed = await first.agent.post("/api/auth/password").set(CSRF_HEADER, first.token).send({
      phone: "09120000003",
      requestId: otp.body.requestId,
      code: "1234",
      password: "staff-secret-2",
      currentPassword: "staff-secret",
    });
    expect(changed.status).toBe(201);
    const stillIn = await first.agent.get("/api/me");
    expect(stillIn.body.userId).toBe("staff-aria");
    const other = await second.agent.get("/api/me");
    expect(other.body.role).toBe("guest");
    expect(other.body.userId).toBeNull();
  });

  it("refuses onboarding for an inactive user", async () => {
    await prisma.session.deleteMany({ where: { verifiedPhone: "09121110008" } });
    await prisma.user.deleteMany({ where: { phone: "09121110008" } });
    const agent = request.agent(app.getHttpServer());
    const token = await csrf(agent);
    const requested = await agent.post("/api/auth/otp/request").set(CSRF_HEADER, token).send({ phone: "09121110008" });
    const verified = await agent.post("/api/auth/otp/verify").set(CSRF_HEADER, token).send({
      requestId: requested.body.requestId,
      code: "1234",
    });
    expect(verified.status).toBe(201);
    await prisma.user.upsert({
      where: { phone: "09121110008" },
      update: { active: false },
      create: {
        id: "inactive-guest",
        phone: "09121110008",
        name: "غیرفعال",
        role: "customer",
        citySelected: true,
        referralCode: "INA88",
        active: false,
      },
    });
    const onboarded = await agent.post("/api/auth/onboarding").set(CSRF_HEADER, token).send({
      phone: "09121110008",
      role: "customer",
    });
    expect(onboarded.status).toBe(403);
    expect(onboarded.body.error.code).toBe("auth: invalid_credentials");
  });

  it("logs out and then treats the session as a guest", async () => {
    const agent = request.agent(app.getHttpServer());
    const token = await csrf(agent);
    const requested = await agent.post("/api/auth/otp/request").set(CSRF_HEADER, token).send({ phone: "09120000001" });
    await agent.post("/api/auth/otp/verify").set(CSRF_HEADER, token).send({
      requestId: requested.body.requestId,
      code: "1234",
    });
    const me = await agent.get("/api/me");
    expect(me.body.userId).toBe("customer-ali");
    await agent.post("/api/auth/logout").set(CSRF_HEADER, token).send({});
    const after = await agent.get("/api/me");
    expect(after.body.role).toBe("guest");
    expect(after.body.userId).toBeNull();
  });

  it("does not let one session read or rewrite another user", async () => {
    const agentA = request.agent(app.getHttpServer());
    const tokenA = await csrf(agentA);
    const reqA = await agentA.post("/api/auth/otp/request").set(CSRF_HEADER, tokenA).send({ phone: "09120000001" });
    await agentA.post("/api/auth/otp/verify").set(CSRF_HEADER, tokenA).send({ requestId: reqA.body.requestId, code: "1234" });
    await agentA.patch("/api/me").set(CSRF_HEADER, tokenA).send({ name: "کاربر الف", userId: "owner-aria", role: "admin" });

    const agentB = request.agent(app.getHttpServer());
    const tokenB = await csrf(agentB);
    const reqB = await agentB.post("/api/auth/otp/request").set(CSRF_HEADER, tokenB).send({ phone: "09120000002" });
    await agentB.post("/api/auth/otp/verify").set(CSRF_HEADER, tokenB).send({ requestId: reqB.body.requestId, code: "1234" });
    await agentB.patch("/api/me").set(CSRF_HEADER, tokenB).send({ name: "کاربر ب" });

    const meA = await agentA.get("/api/me");
    const meB = await agentB.get("/api/me");
    expect(meA.body.userId).toBe("customer-ali");
    expect(meA.body.role).toBe("customer");
    expect(meA.body.name).toBe("کاربر الف");
    expect(meB.body.userId).toBe("owner-aria");
    expect(meB.body.name).toBe("کاربر ب");
  });

  it("rejects PATCH /me fields with the wrong type or length", async () => {
    const { agent, token } = await loginCustomer(app, "09120000001");
    const badType = await agent.patch("/api/me").set(CSRF_HEADER, token).send({ name: 12 });
    expect(badType.status).toBe(400);
    const tooLong = await agent.patch("/api/me").set(CSRF_HEADER, token).send({ name: "ا".repeat(81) });
    expect(tooLong.status).toBe(400);
    const badLat = await agent.patch("/api/me").set(CSRF_HEADER, token).send({ lat: "35.7" });
    expect(badLat.status).toBe(400);
  });

  it("requires CSRF when a session cookie is present, even with the Android platform header", async () => {
    const { agent } = await loginCustomer(app, "09120000001");
    const missing = await agent.patch("/api/me").send({ name: "بدون csrf" });
    expect(missing.status).toBe(403);
    expect(missing.body.error.code).toBe("auth:csrf");
    const spoofed = await agent
      .patch("/api/me")
      .set("x-client-platform", "android")
      .send({ name: "اندروید جعلی" });
    expect(spoofed.status).toBe(403);
    expect(spoofed.body.error.code).toBe("auth:csrf");
  });

  it("sets SameSite=Lax on the session cookie", async () => {
    const agent = request.agent(app.getHttpServer());
    const token = await csrf(agent);
    const requested = await agent.post("/api/auth/otp/request").set(CSRF_HEADER, token).send({ phone: "09120000001" });
    const verified = await agent.post("/api/auth/otp/verify").set(CSRF_HEADER, token).send({
      requestId: requested.body.requestId,
      code: "1234",
    });
    const sid = cookieHeader(verified, "sid");
    expect(sid).toMatch(/SameSite=Lax/i);
  });

  it("issues a Bearer token for Android without a session cookie", async () => {
    const requested = await request(app.getHttpServer())
      .post("/api/auth/otp/request")
      .set("x-client-platform", "android")
      .send({ phone: "09120000003" });
    expect(requested.status).toBe(201);
    const verified = await request(app.getHttpServer())
      .post("/api/auth/otp/verify")
      .set("x-client-platform", "android")
      .send({ requestId: requested.body.requestId, code: "1234" });
    expect(verified.status).toBe(201);
    expect(verified.body.accessToken).toEqual(expect.any(String));
    const cookies = verified.headers["set-cookie"];
    const cookieList = Array.isArray(cookies) ? cookies : cookies ? [cookies] : [];
    expect(cookieList.some((item) => item.startsWith("sid="))).toBe(false);
    const me = await request(app.getHttpServer())
      .get("/api/me")
      .set("authorization", `Bearer ${verified.body.accessToken}`);
    expect(me.body.userId).toBe("staff-aria");
  });
});

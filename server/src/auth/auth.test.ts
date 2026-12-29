import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";
import request from "supertest";
import { AppModule } from "../app.module.js";
import { ApiExceptionFilter } from "../api-exception.filter.js";
import { ensureCsrfCookie } from "./auth.controller.js";
import { CSRF_COOKIE, CSRF_HEADER, parseCookies } from "../cookies.js";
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

describe("B2 auth", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let redis: RedisService;

  beforeAll(async () => {
    process.env.DATABASE_URL ??= "postgresql://sarevaqt:sarevaqt@127.0.0.1:5432/sarevaqt";
    process.env.REDIS_URL ??= "redis://127.0.0.1:6379";
    process.env.SESSION_SECRET ??= "test-secret";
    process.env.DEV_FIXED_OTP = "1";
    process.env.NODE_ENV = "test";
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api");
    app.useGlobalFilters(new ApiExceptionFilter());
    app.use((req: Request, res: Response, next: NextFunction) => {
      ensureCsrfCookie(req, res);
      const mutating = ["POST", "PATCH", "PUT", "DELETE"].includes(req.method);
      const bearer = typeof req.headers.authorization === "string"
        && req.headers.authorization.toLowerCase().startsWith("bearer ");
      const android = req.headers["x-client-platform"] === "android";
      if (mutating && !bearer && !android) {
        const cookies = parseCookies(req.headers.cookie);
        const header = req.headers[CSRF_HEADER];
        if (!cookies[CSRF_COOKIE] || header !== cookies[CSRF_COOKIE]) {
          res.status(403).json({ error: { code: "auth:csrf", message: "CSRF check failed" } });
          return;
        }
      }
      next();
    });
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

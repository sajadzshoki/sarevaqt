import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "./app.module.js";
import { ApiExceptionFilter } from "./api-exception.filter.js";

describe("GET /api/health", () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.DATABASE_URL ??= "postgresql://sarevaqt:sarevaqt@127.0.0.1:5432/sarevaqt";
    process.env.REDIS_URL ??= "redis://127.0.0.1:6379";
    process.env.NODE_ENV ??= "test";
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api");
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("reports database and redis readiness", async () => {
    const response = await request(app.getHttpServer()).get("/api/health");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true, db: true, redis: true });
  });

  it("returns the shared error shape for unknown routes", async () => {
    const response = await request(app.getHttpServer()).get("/api/missing");
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("http: 404");
    expect(response.body.error.message).toBeTruthy();
    expect(JSON.stringify(response.body)).not.toMatch(/stack|sql/i);
  });
});

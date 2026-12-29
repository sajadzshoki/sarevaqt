import "reflect-metadata";
import { loadEnv } from "./env.js";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NextFunction, Request, Response } from "express";
import { AppModule } from "./app.module.js";
import { ApiExceptionFilter } from "./api-exception.filter.js";
import { ensureCsrfCookie } from "./auth/auth.controller.js";
import { CSRF_COOKIE, CSRF_HEADER, parseCookies } from "./cookies.js";
import { PrismaService } from "./prisma.service.js";
import { seedDevUsers } from "./auth/dev-seed.js";

async function bootstrap(): Promise<void> {
  const env = loadEnv();
  process.env.DATABASE_URL = env.databaseUrl;
  process.env.REDIS_URL = env.redisUrl;

  const app = await NestFactory.create(AppModule, { logger: ["error", "warn", "log"] });
  app.setGlobalPrefix("api");
  app.useSecurityHeaders();
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    next();
  });
  app.enableCors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (!origin || env.corsOrigins.includes(origin)) callback(null, true);
      else callback(null, false);
    },
    credentials: true,
    allowedHeaders: ["content-type", "authorization", "x-csrf-token", "x-client-platform"],
  });
  app.useGlobalFilters(new ApiExceptionFilter());
  app.use((req: Request, res: Response, next: NextFunction) => {
    const pathOnly = req.url.split("?")[0] ?? req.url;
    Logger.log(`${req.method} ${pathOnly}`, "HTTP");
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

  const prisma = app.get(PrismaService);
  await seedDevUsers(prisma);

  await app.listen(env.port);
  Logger.log(`API listening on ${env.port}`, "Bootstrap");
}

void bootstrap();

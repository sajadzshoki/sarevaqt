import "reflect-metadata";
import { loadEnv } from "./env.js";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NextFunction, Request, Response } from "express";
import { AppModule } from "./app.module.js";
import { ApiExceptionFilter } from "./api-exception.filter.js";
import { seedDevUsers } from "./auth/dev-seed.js";
import { seedCatalog } from "./catalog/catalog-seed.js";
import { seedReferenceData } from "./catalog/reference-seed.js";
import { applyTrustProxy, csrfProtection } from "./http-security.js";
import { PrismaService } from "./prisma.service.js";

async function bootstrap(): Promise<void> {
  const env = loadEnv();
  process.env.DATABASE_URL = env.databaseUrl;
  process.env.REDIS_URL = env.redisUrl;

  const app = await NestFactory.create(AppModule, { logger: ["error", "warn", "log"] });
  applyTrustProxy(app, env.trustProxyHops);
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
  app.use((req: Request, _res: Response, next: NextFunction) => {
    const pathOnly = req.url.split("?")[0] ?? req.url;
    Logger.log(`${req.method} ${pathOnly}`, "HTTP");
    next();
  });
  app.use(csrfProtection);

  const prisma = app.get(PrismaService);
  await seedReferenceData(prisma);
  if (env.seedDevUsers) {
    await seedDevUsers(prisma);
    await seedCatalog(prisma);
  }

  await app.listen(env.port);
  Logger.log(`API listening on ${env.port}`, "Bootstrap");
}

void bootstrap();

import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { ApiExceptionFilter } from "./api-exception.filter.js";
import { loadEnv } from "./env.js";

async function bootstrap(): Promise<void> {
  const env = loadEnv();
  process.env.DATABASE_URL = env.databaseUrl;
  process.env.REDIS_URL = env.redisUrl;

  const app = await NestFactory.create(AppModule, { logger: ["error", "warn", "log"] });
  app.setGlobalPrefix("api");
  app.useSecurityHeaders();
  app.enableCors({ origin: env.corsOrigins, credentials: true });
  app.useGlobalFilters(new ApiExceptionFilter());
  app.use((req: { method: string; url: string }, _res: unknown, next: () => void) => {
    const pathOnly = req.url.split("?")[0] ?? req.url;
    Logger.log(`${req.method} ${pathOnly}`, "HTTP");
    next();
  });

  await app.listen(env.port);
  Logger.log(`API listening on ${env.port}`, "Bootstrap");
}

void bootstrap();

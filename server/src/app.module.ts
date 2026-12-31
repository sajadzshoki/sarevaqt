import { Module } from "@nestjs/common";
import { AuthController } from "./auth/auth.controller.js";
import { AuthService } from "./auth/auth.service.js";
import { CatalogController } from "./catalog/catalog.controller.js";
import { CatalogService } from "./catalog/catalog.service.js";
import { ManagementController } from "./catalog/management.controller.js";
import { ManagementService } from "./catalog/management.service.js";
import { loadEnv } from "./env.js";
import { HealthController } from "./health.controller.js";
import { MeController } from "./me/me.controller.js";
import { PrismaService } from "./prisma.service.js";
import { RedisService } from "./redis.service.js";
import { FakeSmsSender } from "./sms/fake-sms.sender.js";
import { KavenegarSmsSender } from "./sms/kavenegar.sender.js";
import { SMS_SENDER } from "./sms/sms-sender.js";

@Module({
  controllers: [HealthController, AuthController, MeController, CatalogController, ManagementController],
  providers: [
    PrismaService,
    RedisService,
    AuthService,
    CatalogService,
    ManagementService,
    {
      provide: SMS_SENDER,
      useFactory: () => {
        const env = loadEnv();
        if (env.nodeEnv === "production") {
          if (!env.kavenegarApiKey) {
            throw new Error("Refusing to start: KAVENEGAR_API_KEY is required in production");
          }
          return new KavenegarSmsSender(env.kavenegarApiKey, env.kavenegarOtpTemplate);
        }
        return new FakeSmsSender();
      },
    },
  ],
})
export class AppModule {}

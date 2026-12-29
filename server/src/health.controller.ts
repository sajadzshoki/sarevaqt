import { Controller, Get, Inject, ServiceUnavailableException } from "@nestjs/common";
import { PrismaService } from "./prisma.service.js";
import { RedisService } from "./redis.service.js";

@Controller("health")
export class HealthController {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(RedisService) private readonly redis: RedisService,
  ) {}

  @Get()
  async getHealth(): Promise<{ ok: true; db: true; redis: true }> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      const redisOk = await this.redis.ping();
      if (!redisOk) throw new Error("redis");
    } catch {
      throw new ServiceUnavailableException({
        error: { code: "health:unavailable", message: "Service unavailable" },
      });
    }
    return { ok: true, db: true, redis: true };
  }
}

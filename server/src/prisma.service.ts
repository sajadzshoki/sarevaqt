import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { loadEnv } from "./env.js";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  queryCount = 0;
  counting = false;
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: [{ emit: "event", level: "query" }],
    });
    (this as PrismaClient).$on("query" as never, () => {
      if (this.counting) this.queryCount += 1;
    });
  }

  startQueryCount(): void {
    this.counting = true;
    this.queryCount = 0;
  }

  stopQueryCount(): number {
    this.counting = false;
    return this.queryCount;
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    if (loadEnv().nodeEnv === "development") {
      let windowCount = 0;
      (this as PrismaClient).$on("query" as never, () => {
        windowCount += 1;
      });
      setInterval(() => {
        if (windowCount > 0) this.logger.log(`queries ${windowCount}`);
        windowCount = 0;
      }, 5000).unref();
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}

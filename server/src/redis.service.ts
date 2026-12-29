import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { Redis } from "ioredis";
import { loadEnv } from "./env.js";

@Injectable()
export class RedisService implements OnModuleDestroy {
  readonly client: Redis;

  constructor() {
    this.client = new Redis(loadEnv().redisUrl, { maxRetriesPerRequest: 1, lazyConnect: true });
  }

  async ping(): Promise<boolean> {
    if (this.client.status === "wait") await this.client.connect();
    return (await this.client.ping()) === "PONG";
  }

  async onModuleDestroy(): Promise<void> {
    this.client.disconnect();
  }
}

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
    await this.ensure();
    return (await this.client.ping()) === "PONG";
  }

  async incrWithTtl(key: string, ttlSeconds: number): Promise<number> {
    await this.ensure();
    const count = await this.client.incr(key);
    if (count === 1) await this.client.expire(key, ttlSeconds);
    return count;
  }

  async del(key: string): Promise<void> {
    await this.ensure();
    await this.client.del(key);
  }

  async decr(key: string): Promise<number> {
    await this.ensure();
    const count = await this.client.decr(key);
    if (count <= 0) {
      await this.client.del(key);
      return 0;
    }
    return count;
  }

  private async ensure(): Promise<void> {
    if (this.client.status === "wait") await this.client.connect();
  }

  async onModuleDestroy(): Promise<void> {
    this.client.disconnect();
  }
}

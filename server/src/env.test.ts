import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { loadEnv, loadRootEnvFile } from "./env.js";

const KEY = "SAREVAQT_ENV_FILE_TEST";

const ENV_KEYS = [
  "NODE_ENV",
  "DATABASE_URL",
  "REDIS_URL",
  "SESSION_SECRET",
  "CORS_ORIGINS",
  "TRUST_PROXY",
  "SEED_DEV_USERS",
  "DEV_FIXED_OTP",
] as const;

function snapshotEnv(): Record<string, string | undefined> {
  return Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));
}

function restoreEnv(saved: Record<string, string | undefined>): void {
  for (const key of ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
}

describe("loadRootEnvFile", () => {
  afterEach(() => {
    delete process.env[KEY];
  });

  it("loads missing keys from the env file and leaves real env vars unchanged", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "sarevaqt-env-"));
    const filePath = path.join(dir, ".env");
    writeFileSync(filePath, `${KEY}=from-file\n`);

    process.env[KEY] = "from-process";
    loadRootEnvFile(filePath);
    expect(process.env[KEY]).toBe("from-process");

    delete process.env[KEY];
    loadRootEnvFile(filePath);
    expect(process.env[KEY]).toBe("from-file");
  });
});

describe("loadEnv fail-closed", () => {
  const saved = snapshotEnv();

  afterEach(() => {
    restoreEnv(saved);
  });

  it("refuses to start when NODE_ENV is missing", () => {
    delete process.env.NODE_ENV;
    expect(() => loadEnv({ loadFile: false })).toThrow(/NODE_ENV/);
  });

  it("refuses to start unless NODE_ENV is exactly development, test, or production", () => {
    process.env.NODE_ENV = "staging";
    expect(() => loadEnv({ loadFile: false })).toThrow(/NODE_ENV/);
    process.env.NODE_ENV = "Production";
    expect(() => loadEnv({ loadFile: false })).toThrow(/NODE_ENV/);
    process.env.NODE_ENV = "development";
    expect(loadEnv({ loadFile: false }).nodeEnv).toBe("development");
  });

  it("does not seed test users unless SEED_DEV_USERS is set", () => {
    process.env.NODE_ENV = "test";
    delete process.env.SEED_DEV_USERS;
    expect(loadEnv({ loadFile: false }).seedDevUsers).toBe(false);
    process.env.SEED_DEV_USERS = "1";
    expect(loadEnv({ loadFile: false }).seedDevUsers).toBe(true);
  });

  it("refuses production defaults for secrets and localhost CORS", () => {
    process.env.NODE_ENV = "production";
    process.env.DATABASE_URL = "postgresql://prod:prod@db:5432/sarevaqt";
    process.env.REDIS_URL = "redis://redis:6379";
    delete process.env.SESSION_SECRET;
    delete process.env.CORS_ORIGINS;
    delete process.env.DEV_FIXED_OTP;
    delete process.env.SEED_DEV_USERS;
    expect(() => loadEnv({ loadFile: false })).toThrow(/SESSION_SECRET/);

    process.env.SESSION_SECRET = "prod-secret";
    const env = loadEnv({ loadFile: false });
    expect(env.sessionSecret).toBe("prod-secret");
    expect(env.corsOrigins).toEqual([]);
    expect(env.corsOrigins.some((origin) => origin.includes("localhost"))).toBe(false);
    expect(env.cookieSameSite).toBe("lax");
  });

  it("refuses TRUST_PROXY=true so forwarded headers cannot be spoofed wholesale", () => {
    process.env.NODE_ENV = "test";
    process.env.TRUST_PROXY = "true";
    expect(() => loadEnv({ loadFile: false })).toThrow(/TRUST_PROXY/);
    process.env.TRUST_PROXY = "1";
    expect(loadEnv({ loadFile: false }).trustProxyHops).toBe(1);
  });

  it("still fills missing non-production keys from an env file", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "sarevaqt-loadenv-"));
    const filePath = path.join(dir, ".env");
    writeFileSync(filePath, "NODE_ENV=development\nSESSION_SECRET=from-file-secret\n");
    delete process.env.NODE_ENV;
    delete process.env.SESSION_SECRET;
    loadRootEnvFile(filePath);
    const env = loadEnv({ loadFile: false });
    expect(env.nodeEnv).toBe("development");
    expect(env.sessionSecret).toBe("from-file-secret");
  });
});

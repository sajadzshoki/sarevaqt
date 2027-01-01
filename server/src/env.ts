import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export interface AppEnv {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  redisUrl: string;
  corsOrigins: string[];
  sessionSecret: string;
  cookieSecure: boolean;
  cookieSameSite: "lax";
  trustProxyHops: number;
  seedDevUsers: boolean;
  devFixedOtp: boolean;
  kavenegarApiKey: string;
  kavenegarOtpTemplate: string;
}

const DEV_CORS_ORIGINS =
  "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174,https://localhost,capacitor://localhost";

function required(name: string, fallback?: string): string {
  const value = process.env[name]?.trim() || fallback;
  if (!value) throw new Error(`Missing required env ${name}`);
  return value;
}

const ALLOWED_NODE_ENVS = new Set(["development", "test", "production"]);

function requireNodeEnv(): string {
  const nodeEnv = process.env.NODE_ENV?.trim();
  if (!nodeEnv) throw new Error("Missing required env NODE_ENV");
  if (!ALLOWED_NODE_ENVS.has(nodeEnv)) {
    throw new Error("NODE_ENV must be exactly development, test, or production");
  }
  return nodeEnv;
}

function parseTrustProxyHops(raw: string | undefined): number {
  const value = raw?.trim();
  if (!value || value === "0" || value.toLowerCase() === "false") return 0;
  if (!/^[1-9]\d*$/.test(value)) {
    throw new Error("TRUST_PROXY must be a hop count (0 or a positive integer)");
  }
  return Number(value);
}

function parseCorsOrigins(nodeEnv: string): string[] {
  const raw = process.env.CORS_ORIGINS?.trim();
  const source = raw || (nodeEnv === "production" ? "" : DEV_CORS_ORIGINS);
  return source
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

/** Repo-root `.env`. Existing process env wins; production does not read the file. */
export function loadRootEnvFile(filePath = rootEnvPath()): void {
  if (process.env.NODE_ENV?.trim() === "production") return;
  if (!existsSync(filePath)) return;

  const text = readFileSync(filePath, "utf8");
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    if (!key || process.env[key] !== undefined) continue;
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith("\"") && value.endsWith("\"")) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

function rootEnvPath(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.env");
}

loadRootEnvFile();

export function loadEnv(options?: { loadFile?: boolean }): AppEnv {
  if (options?.loadFile !== false) loadRootEnvFile();
  const nodeEnv = requireNodeEnv();
  if (nodeEnv === "production" && process.env.DEV_FIXED_OTP === "1") {
    throw new Error("Refusing to start: DEV_FIXED_OTP cannot be enabled in production");
  }
  if (nodeEnv === "production" && process.env.SEED_DEV_USERS === "1") {
    throw new Error("Refusing to start: SEED_DEV_USERS cannot be enabled in production");
  }
  return {
    nodeEnv,
    port: Number(process.env.PORT ?? 3000),
    databaseUrl: required("DATABASE_URL", nodeEnv === "production" ? undefined : "postgresql://sarevaqt:sarevaqt@127.0.0.1:5432/sarevaqt"),
    redisUrl: required("REDIS_URL", nodeEnv === "production" ? undefined : "redis://127.0.0.1:6379"),
    corsOrigins: parseCorsOrigins(nodeEnv),
    sessionSecret: required("SESSION_SECRET", nodeEnv === "production" ? undefined : "dev-only-change-me"),
    cookieSecure: nodeEnv === "production",
    cookieSameSite: "lax",
    trustProxyHops: parseTrustProxyHops(process.env.TRUST_PROXY),
    seedDevUsers: process.env.SEED_DEV_USERS === "1" && nodeEnv !== "production",
    devFixedOtp: process.env.DEV_FIXED_OTP === "1" && nodeEnv !== "production",
    kavenegarApiKey: process.env.KAVENEGAR_API_KEY?.trim() ?? "",
    kavenegarOtpTemplate: process.env.KAVENEGAR_OTP_TEMPLATE?.trim() || "verify",
  };
}

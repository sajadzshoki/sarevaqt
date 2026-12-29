export interface AppEnv {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  redisUrl: string;
  corsOrigins: string[];
  sessionSecret: string;
}

function required(name: string, fallback?: string): string {
  const value = process.env[name]?.trim() || fallback;
  if (!value) throw new Error(`Missing required env ${name}`);
  return value;
}

export function loadEnv(): AppEnv {
  const nodeEnv = process.env.NODE_ENV?.trim() || "development";
  if (nodeEnv === "production" && process.env.DEV_FIXED_OTP === "1") {
    throw new Error("Refusing to start: DEV_FIXED_OTP cannot be enabled in production");
  }
  return {
    nodeEnv,
    port: Number(process.env.PORT ?? 3000),
    databaseUrl: required("DATABASE_URL", nodeEnv === "production" ? undefined : "postgresql://sarevaqt:sarevaqt@127.0.0.1:5432/sarevaqt"),
    redisUrl: required("REDIS_URL", nodeEnv === "production" ? undefined : "redis://127.0.0.1:6379"),
    corsOrigins: (process.env.CORS_ORIGINS ?? "http://localhost:5173,http://127.0.0.1:5173")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    sessionSecret: required("SESSION_SECRET", nodeEnv === "production" ? undefined : "dev-only-change-me"),
  };
}

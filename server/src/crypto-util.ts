import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export function randomId(prefix: string): string {
  return `${prefix}-${randomBytes(12).toString("hex")}`;
}

export function randomToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(secret: string, token: string): string {
  return createHmac("sha256", secret).update(token).digest("hex");
}

export function hmacOtp(secret: string, requestId: string, code: string): string {
  return createHmac("sha256", secret).update(`${requestId}:${code}`).digest("hex");
}

export function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

const REFERRAL_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function randomReferralCode(): string {
  const bytes = randomBytes(5);
  return [...bytes].map((byte) => REFERRAL_ALPHABET[byte % REFERRAL_ALPHABET.length]).join("");
}

export function randomOtpCode(): string {
  const value = randomBytes(4).readUInt32BE(0) % 10000;
  return String(value).padStart(4, "0");
}

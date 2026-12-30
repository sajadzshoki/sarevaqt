import { Inject, Injectable } from "@nestjs/common";
import { hash, verify } from "@node-rs/argon2";
import type { OtpPurpose, User } from "@prisma/client";
import { apiError } from "../http-error.js";
import { hmacOtp, randomId, randomOtpCode, randomReferralCode, randomToken, hashToken, safeEqual } from "../crypto-util.js";
import { loadEnv } from "../env.js";
import { isValidPhone, normalizePhone } from "../phone.js";
import { PrismaService } from "../prisma.service.js";
import { RedisService } from "../redis.service.js";
import { guestSession, sessionFromUser, type SessionView } from "../session-view.js";
import { SMS_SENDER, type SmsSender } from "../sms/sms-sender.js";

const OTP_TTL_MS = 2 * 60 * 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const GUEST_SESSION_TTL_MS = 15 * 60 * 1000;
const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const OTP_PHONE_LIMIT = 5;
const OTP_IP_LIMIT = 20;
const OTP_DAILY_CAP = 10;
const OTP_ATTEMPT_LIMIT = 5;
const PASSWORD_ATTEMPT_LIMIT = 5;
const PASSWORD_IP_LIMIT = 20;
const WINDOW_SECONDS = 15 * 60;

export interface IssuedSession {
  token: string;
  session: SessionView;
  isNewUser: boolean;
  maxAgeMs: number;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(RedisService) private readonly redis: RedisService,
    @Inject(SMS_SENDER) private readonly sms: SmsSender,
  ) {}

  async requestOtp(phoneRaw: string, purpose: OtpPurpose, ip: string): Promise<{ requestId: string; expiresIn: number }> {
    const phone = this.requirePhone(phoneRaw);
    if (purpose === "password") {
      const user = await this.prisma.user.findUnique({ where: { phone } });
      if (!user) throw apiError(404, "auth: account_not_found", "Account not found");
    }
    await this.enforceOtpRateLimit(phone, ip);
    const env = loadEnv();
    const requestId = randomId("otp");
    const code = env.devFixedOtp ? "1234" : randomOtpCode();
    await this.prisma.otpChallenge.updateMany({
      where: { phone, purpose, consumedAt: null },
      data: { consumedAt: new Date() },
    });
    await this.prisma.otpChallenge.create({
      data: {
        id: requestId,
        phone,
        purpose,
        codeHmac: hmacOtp(env.sessionSecret, requestId, code),
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
      },
    });
    try {
      await this.sms.sendOtp(phone, code);
    } catch (error) {
      await this.prisma.otpChallenge.delete({ where: { id: requestId } }).catch(() => undefined);
      throw error;
    }
    return { requestId, expiresIn: OTP_TTL_MS / 1000 };
  }

  async verifyOtp(requestId: string, code: string): Promise<IssuedSession> {
    const challenge = await this.consumeOtp(requestId, code, "login");
    const user = await this.prisma.user.findUnique({ where: { phone: challenge.phone } });
    if (user) {
      if (!user.active) throw apiError(403, "auth: invalid_credentials", "Account disabled");
      return this.issueUserSession(user, false);
    }
    return this.issueGuestSession(challenge.phone);
  }

  async loginWithPassword(phoneRaw: string, password: string, ip: string): Promise<IssuedSession> {
    const phone = this.requirePhone(phoneRaw);
    await this.consumePasswordAttempt(phone, ip);
    const user = await this.prisma.user.findUnique({ where: { phone } });
    if (!user?.passwordHash || !(await verify(user.passwordHash, password))) {
      throw apiError(401, "auth: invalid_credentials", "Invalid credentials");
    }
    await this.releasePasswordAttempt(phone, ip);
    if (!user.active) throw apiError(403, "auth: invalid_credentials", "Account disabled");
    return this.issueUserSession(user, false);
  }

  async loginAdmin(
    input: { requestId: string; phone: string; code: string; password: string },
    ip: string,
  ): Promise<IssuedSession> {
    const phone = this.requirePhone(input.phone);
    await this.consumePasswordAttempt(phone, ip);
    const user = await this.prisma.user.findUnique({
      where: { phone },
      include: { adminAccount: true },
    });
    if (!user || user.role !== "admin" || !user.adminAccount?.active || !user.passwordHash) {
      throw apiError(401, "auth: invalid_credentials", "Invalid credentials");
    }
    if (!(await verify(user.passwordHash, input.password))) {
      throw apiError(401, "auth: invalid_credentials", "Invalid credentials");
    }
    await this.releasePasswordAttempt(phone, ip);
    await this.consumeOtp(input.requestId, input.code, "login", phone);
    return this.issueUserSession(user, true);
  }

  async completeOnboarding(
    token: string | null,
    body: { phone?: string; role?: string; businessMode?: string },
  ): Promise<IssuedSession> {
    const current = await this.requireLiveSession(token);
    const phone = current.verifiedPhone;
    if (!phone) throw apiError(401, "auth:login_required", "Login required");
    if (body.phone && normalizePhone(body.phone) !== phone) {
      throw apiError(400, "auth: invalid_phone", "Phone does not match the verified session");
    }
    const existing = await this.prisma.user.findUnique({ where: { phone } });
    if (existing) {
      if (!existing.active) throw apiError(403, "auth: invalid_credentials", "Account disabled");
      return this.issueUserSession(existing, false, current.id);
    }

    const role = body.role === "business" ? "business" : body.role === "customer" || !body.role ? "customer" : null;
    if (!role) throw apiError(400, "http: 400", "Invalid role");
    const user = await this.prisma.user.create({
      data: {
        id: randomId("user"),
        phone,
        role,
        referralCode: await this.uniqueReferralCode(),
        businessMode: role === "business" ? (body.businessMode === "showcase" ? "showcase" : "booking") : null,
      },
    });
    return this.issueUserSession(user, false, current.id);
  }

  async setPassword(token: string | null, input: {
    phone: string;
    requestId: string;
    code: string;
    password: string;
    currentPassword?: string;
  }, ip: string): Promise<void> {
    const current = await this.requireLiveSession(token);
    if (!current.userId) throw apiError(401, "auth:login_required", "Login required");
    const user = await this.prisma.user.findUnique({ where: { id: current.userId } });
    if (!user) throw apiError(401, "auth:login_required", "Login required");
    if (normalizePhone(input.phone) !== user.phone) {
      throw apiError(400, "auth: invalid_phone", "Phone does not match the session");
    }
    if (!input.password || input.password.length < 8) {
      throw apiError(400, "auth: invalid_password", "Invalid password");
    }
    if (user.passwordHash) {
      await this.consumeCurrentPasswordAttempt(user.id, ip);
      if (!input.currentPassword || !(await verify(user.passwordHash, input.currentPassword))) {
        throw apiError(401, "auth: invalid_credentials", "Invalid credentials");
      }
      await this.releaseCurrentPasswordAttempt(user.id, ip);
    }
    await this.consumeOtp(input.requestId, input.code, "password", user.phone);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await hash(input.password) },
    });
    await this.prisma.session.updateMany({
      where: { userId: user.id, revokedAt: null, id: { not: current.id } },
      data: { revokedAt: new Date() },
    });
  }

  async logout(token: string | null): Promise<void> {
    if (!token) return;
    const env = loadEnv();
    await this.prisma.session.updateMany({
      where: { tokenHash: hashToken(env.sessionSecret, token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async readSession(token: string | null): Promise<{ session: SessionView; userId: string | null }> {
    if (!token) return { session: guestSession(), userId: null };
    const row = await this.findLiveSession(token);
    if (!row) return { session: guestSession(), userId: null };
    if (!row.userId) return { session: guestSession(row.verifiedPhone ?? undefined), userId: null };
    const user = await this.prisma.user.findUnique({ where: { id: row.userId } });
    if (!user || !user.active) return { session: guestSession(), userId: null };
    return { session: sessionFromUser(user, row.adminAuthenticated), userId: user.id };
  }

  async updateProfile(token: string | null, patch: Record<string, unknown>): Promise<SessionView> {
    const current = await this.requireLiveSession(token);
    if (!current.userId) {
      const { session } = await this.readSession(token);
      return session;
    }
    const data: {
      name?: string;
      cityId?: string;
      citySelected?: boolean;
      neighborhoodId?: string | null;
      avatarUrl?: string | null;
      addressText?: string;
      lat?: number | null;
      lng?: number | null;
    } = {};
    if (typeof patch.name === "string") data.name = patch.name;
    if (typeof patch.cityId === "string") data.cityId = patch.cityId;
    if (typeof patch.citySelected === "boolean") data.citySelected = patch.citySelected;
    if (patch.neighborhoodId === null || typeof patch.neighborhoodId === "string") {
      data.neighborhoodId = patch.neighborhoodId;
    }
    const nextCityId = data.cityId ?? (await this.prisma.user.findUnique({
      where: { id: current.userId },
      select: { cityId: true },
    }))?.cityId;
    if (typeof data.neighborhoodId === "string") {
      const neighborhood = await this.prisma.neighborhood.findFirst({
        where: { id: data.neighborhoodId, cityId: nextCityId, active: true },
        select: { id: true },
      });
      if (!neighborhood) throw apiError(400, "http: 400", "Invalid neighborhood");
    }
    if (patch.avatarUrl === null || typeof patch.avatarUrl === "string") data.avatarUrl = patch.avatarUrl;
    if (typeof patch.addressText === "string") data.addressText = patch.addressText;
    if (patch.lat === null || typeof patch.lat === "number") data.lat = patch.lat;
    if (patch.lng === null || typeof patch.lng === "number") data.lng = patch.lng;
    const user = await this.prisma.user.update({ where: { id: current.userId }, data });
    return sessionFromUser(user, current.adminAuthenticated);
  }

  private async consumeOtp(
    requestId: string,
    code: string,
    purpose: OtpPurpose,
    phone?: string,
  ): Promise<{ phone: string }> {
    const now = new Date();
    const counted = await this.prisma.otpChallenge.updateMany({
      where: {
        id: requestId,
        purpose,
        consumedAt: null,
        expiresAt: { gt: now },
        attemptCount: { lt: OTP_ATTEMPT_LIMIT },
        ...(phone ? { phone } : {}),
      },
      data: { attemptCount: { increment: 1 } },
    });
    if (counted.count !== 1) throw apiError(401, "auth: invalid_otp", "Invalid OTP");

    const challenge = await this.prisma.otpChallenge.findUnique({ where: { id: requestId } });
    if (!challenge) throw apiError(401, "auth: invalid_otp", "Invalid OTP");

    const env = loadEnv();
    const expected = hmacOtp(env.sessionSecret, challenge.id, code.trim());
    if (!safeEqual(expected, challenge.codeHmac)) {
      throw apiError(401, "auth: invalid_otp", "Invalid OTP");
    }
    const consumed = await this.prisma.otpChallenge.updateMany({
      where: {
        id: challenge.id,
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: { consumedAt: new Date() },
    });
    if (consumed.count !== 1) throw apiError(401, "auth: invalid_otp", "Invalid OTP");
    return { phone: challenge.phone };
  }

  private async issueUserSession(user: User, adminAuthenticated: boolean, revokeSessionId?: string): Promise<IssuedSession> {
    if (revokeSessionId) {
      await this.prisma.session.update({ where: { id: revokeSessionId }, data: { revokedAt: new Date() } });
    }
    const env = loadEnv();
    const token = randomToken();
    const maxAgeMs = adminAuthenticated ? ADMIN_SESSION_TTL_MS : SESSION_TTL_MS;
    await this.prisma.session.create({
      data: {
        id: randomId("sess"),
        userId: user.id,
        tokenHash: hashToken(env.sessionSecret, token),
        adminAuthenticated,
        expiresAt: new Date(Date.now() + maxAgeMs),
      },
    });
    return {
      token,
      session: sessionFromUser(user, adminAuthenticated),
      isNewUser: false,
      maxAgeMs,
    };
  }

  private async issueGuestSession(phone: string): Promise<IssuedSession> {
    const env = loadEnv();
    const token = randomToken();
    await this.prisma.session.create({
      data: {
        id: randomId("sess"),
        tokenHash: hashToken(env.sessionSecret, token),
        verifiedPhone: phone,
        expiresAt: new Date(Date.now() + GUEST_SESSION_TTL_MS),
      },
    });
    return { token, session: guestSession(phone), isNewUser: true, maxAgeMs: GUEST_SESSION_TTL_MS };
  }

  private async requireLiveSession(token: string | null) {
    if (!token) throw apiError(401, "auth:login_required", "Login required");
    const row = await this.findLiveSession(token);
    if (!row) throw apiError(401, "auth:login_required", "Login required");
    return row;
  }

  private async findLiveSession(token: string) {
    const env = loadEnv();
    return this.prisma.session.findFirst({
      where: {
        tokenHash: hashToken(env.sessionSecret, token),
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
    });
  }

  private requirePhone(value: string): string {
    const phone = normalizePhone(value);
    if (!isValidPhone(phone)) throw apiError(400, "auth: invalid_phone", "Invalid phone");
    return phone;
  }

  private async enforceOtpRateLimit(phone: string, ip: string): Promise<void> {
    const day = new Date().toISOString().slice(0, 10);
    const phoneCount = await this.redis.incrWithTtl(`otp:phone:${phone}`, WINDOW_SECONDS);
    const ipCount = await this.redis.incrWithTtl(`otp:ip:${ip}`, WINDOW_SECONDS);
    const dayCount = await this.redis.incrWithTtl(`otp:day:${phone}:${day}`, 24 * 60 * 60);
    if (phoneCount > OTP_PHONE_LIMIT || ipCount > OTP_IP_LIMIT || dayCount > OTP_DAILY_CAP) {
      throw apiError(429, "auth:rate_limited", "Too many requests");
    }
  }

  private async consumePasswordAttempt(phone: string, ip: string): Promise<void> {
    const phoneCount = await this.redis.incrWithTtl(`pwd:${phone}`, WINDOW_SECONDS);
    const ipCount = await this.redis.incrWithTtl(`pwd:ip:${ip}`, WINDOW_SECONDS);
    if (phoneCount > PASSWORD_ATTEMPT_LIMIT || ipCount > PASSWORD_IP_LIMIT) {
      throw apiError(429, "auth:rate_limited", "Too many requests");
    }
  }

  private async releasePasswordAttempt(phone: string, ip: string): Promise<void> {
    await this.redis.del(`pwd:${phone}`);
    await this.redis.decr(`pwd:ip:${ip}`);
  }

  private async consumeCurrentPasswordAttempt(userId: string, ip: string): Promise<void> {
    const userCount = await this.redis.incrWithTtl(`pwd:current:${userId}`, WINDOW_SECONDS);
    const ipCount = await this.redis.incrWithTtl(`pwd:current:ip:${ip}`, WINDOW_SECONDS);
    if (userCount > PASSWORD_ATTEMPT_LIMIT || ipCount > PASSWORD_IP_LIMIT) {
      throw apiError(429, "auth:rate_limited", "Too many requests");
    }
  }

  private async releaseCurrentPasswordAttempt(userId: string, ip: string): Promise<void> {
    await this.redis.del(`pwd:current:${userId}`);
    await this.redis.decr(`pwd:current:ip:${ip}`);
  }

  private async uniqueReferralCode(): Promise<string> {
    for (let i = 0; i < 8; i += 1) {
      const code = randomReferralCode();
      const exists = await this.prisma.user.findUnique({ where: { referralCode: code } });
      if (!exists) return code;
    }
    throw apiError(500, "internal", "Internal server error");
  }
}

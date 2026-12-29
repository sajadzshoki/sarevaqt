import {
  findMockAccountByPhone,
  saveMockAccount,
  type MockAccount,
} from "@/mocks/authAccounts";
import { readBusinessMode, writeBusinessMode } from "@/mocks/modeStore";
import { readJson, writeJson } from "@/mocks/store";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { invalidateHomeCache } from "@/lib/homeCache";
import type { BusinessMode, OnboardingRole, Session } from "@/types/models";
import type { AdminLoginInput, AuthResult, AuthService, MaybePromise, OtpRequest, PasswordChangeInput } from "../types";
import { guestSession } from "../session/defaults";
import { applyReferralCodeForUser, newUniqueReferralCode } from "@/mocks/referralStore";
import { readBookings, writeBookings } from "@/mocks/bookingStore";
import { readBusinessCustomers, writeBusinessCustomers } from "@/mocks/reviewStore";


/**
 * MANUAL-6 (D141): bookings a business recorded by phone before this person
 * had an account link to the freshly verified account (and the business's
 * customer record follows). Runs after any referral-code application; the
 * referral `too_late` rule counts online bookings only, so linked manual
 * bookings never block a code.
 */
function linkManualBookingsToAccount(phone: string, userId: string): void {
  const normalized = normalizePhone(phone);
  const bookings = readBookings();
  const linked = bookings.map((booking) =>
    booking.source === "manual"
    && booking.customerPhone
    && normalizePhone(booking.customerPhone) === normalized
    && booking.customerId !== userId
      ? { ...booking, customerId: userId }
      : booking);
  if (linked.some((booking, index) => booking !== bookings[index])) writeBookings(linked);
  const customers = readBusinessCustomers();
  const updated = customers.map((customer) =>
    normalizePhone(customer.phone) === normalized && customer.customerId !== userId
      ? { ...customer, customerId: userId }
      : customer);
  if (updated.some((customer, index) => customer !== customers[index])) writeBusinessCustomers(updated);
}

const OTP_CODE = "1234";
const OTP_TTL_MS = 5 * 60 * 1000;

interface OtpRecord {
  requestId: string;
  phone: string;
  code: string;
  expiresAt: number;
}

type PasswordOtpRecord = OtpRecord;

function withScenario<T>(load: () => T): MaybePromise<T> {
  if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
  if (readScenario() === "slow") return scenarioDelay().then(load);
  return load();
}

function sessionFor(account: MockAccount): Session {
  return {
    role: account.role,
    userId: account.id,
    cityId: account.cityId,
    citySelected: account.citySelected === true,
    neighborhoodId: account.neighborhoodId ?? null,
    phone: account.phone,
    name: account.name,
    avatarUrl: account.avatarUrl ?? null,
    addressText: account.addressText ?? "",
    lat: account.lat ?? null,
    lng: account.lng ?? null,
    passwordSet: Boolean(account.password),
    referralCode: account.referralCode,
    businessId: account.businessId ?? null,
    businessMode: account.businessId
      ? readBusinessMode(account.businessId, account.businessMode ?? "booking")
      : account.businessMode ?? null,
  };
}

function result(account: MockAccount, isNewUser = false): AuthResult {
  return { session: sessionFor(account), isNewUser };
}

function requireAccount(phone: string): MockAccount {
  if (!isValidPhone(phone)) throw new Error("auth: invalid_phone");
  const account = findMockAccountByPhone(phone);
  if (!account) throw new Error("auth: account_not_found");
  return account;
}

export const mockAuthService: AuthService = {
  requestOtp(phone: string): MaybePromise<OtpRequest> {
    return withScenario(() => {
      const normalized = normalizePhone(phone);
      if (!isValidPhone(normalized)) throw new Error("auth: invalid_phone");
      const requestId = `otp-${Date.now()}`;
      writeJson("otpRequest", {
        requestId,
        phone: normalized,
        code: OTP_CODE,
        expiresAt: Date.now() + OTP_TTL_MS,
      });
      return { requestId, expiresIn: OTP_TTL_MS / 1000, demoCode: OTP_CODE };
    });
  },

  verifyOtp(requestId: string, code: string): MaybePromise<AuthResult> {
    return withScenario(() => {
      const request = readJson<OtpRecord | null>("otpRequest", null);
      if (
        !request ||
        request.requestId !== requestId ||
        request.code !== code.trim() ||
        request.expiresAt <= Date.now()
      ) {
        throw new Error("auth: invalid_otp");
      }
      writeJson("otpRequest", null);
      const account = findMockAccountByPhone(request.phone);
      if (account) return result(account);
      return {
        session: guestSession({ phone: request.phone }),
        isNewUser: true,
      };
    });
  },

  loginWithPassword(phone: string, password: string): MaybePromise<AuthResult> {
    return withScenario(() => {
      const account = requireAccount(phone);
      if (!account.password || account.password !== password) {
        throw new Error("auth: invalid_credentials");
      }
      return result(account);
    });
  },

  loginAdmin(input: AdminLoginInput): MaybePromise<AuthResult> {
    return withScenario(() => {
      const account = requireAccount(input.phone);
      if (account.role !== "admin" || !account.password || account.password !== input.password) {
        throw new Error("auth: invalid_credentials");
      }
      const request = readJson<OtpRecord | null>("otpRequest", null);
      if (
        !request
        || request.requestId !== input.requestId
        || request.phone !== normalizePhone(input.phone)
        || request.code !== input.code.trim()
        || request.expiresAt <= Date.now()
      ) {
        throw new Error("auth: invalid_otp");
      }
      writeJson("otpRequest", null);
      const auth = result(account);
      return { ...auth, session: { ...auth.session, adminAuthenticated: true } };
    });
  },

  completeOnboarding(
    phone: string,
    role: OnboardingRole,
    businessMode?: BusinessMode,
    referralCode?: string,
  ): MaybePromise<AuthResult> {
    return withScenario(() => {
      const normalized = normalizePhone(phone);
      if (!isValidPhone(normalized)) throw new Error("auth: invalid_phone");
      const existing = findMockAccountByPhone(normalized);
      if (existing) {
        // Login-flow code for an existing account: apply best-effort under the
        // same rules (once, before first booking); failure never blocks login.
        if (referralCode) applyReferralCodeForUser(existing.id, referralCode);
        linkManualBookingsToAccount(normalized, existing.id);
        return result(existing);
      }
      const account: MockAccount = {
        id: `user-${Date.now()}`,
        phone: normalized,
        role,
        name: "",
        // REF-1: every new account gets its own immutable code at creation.
        referralCode: newUniqueReferralCode(),
        cityId: "tehran",
        citySelected: false,
        // BIZ-1 creates a real owner business on the next step; never reuse a seeded business.
        businessId: null,
        businessMode: role === "business" ? (businessMode ?? "booking") : null,
        createdAt: scenarioNow().toISOString(),
      };
      saveMockAccount(account);
      if (referralCode) applyReferralCodeForUser(account.id, referralCode);
      linkManualBookingsToAccount(normalized, account.id);
      if (role === "business" && account.businessId) {
        writeBusinessMode(account.businessId, account.businessMode ?? "booking");
        invalidateHomeCache();
      }
      return result(account);
    });
  },

  requestPasswordOtp(phone: string): MaybePromise<OtpRequest> {
    return withScenario(() => {
      const normalized = normalizePhone(phone);
      requireAccount(normalized);
      const requestId = `password-otp-${Date.now()}`;
      writeJson("passwordOtpRequest", {
        requestId,
        phone: normalized,
        code: OTP_CODE,
        expiresAt: Date.now() + OTP_TTL_MS,
      });
      return { requestId, expiresIn: OTP_TTL_MS / 1000, demoCode: OTP_CODE };
    });
  },

  setPassword(input: PasswordChangeInput): MaybePromise<void> {
    return withScenario(() => {
      if (!input.password) throw new Error("auth: invalid_password");
      const account = requireAccount(input.phone);
      const request = readJson<PasswordOtpRecord | null>("passwordOtpRequest", null);
      if (!request || request.requestId !== input.requestId
        || request.phone !== normalizePhone(input.phone) || request.code !== input.code.trim()
        || request.expiresAt <= Date.now()) {
        throw new Error("auth: invalid_otp");
      }
      if (account.password && account.password !== input.currentPassword) {
        throw new Error("auth: invalid_credentials");
      }
      saveMockAccount({ ...account, password: input.password });
      writeJson("passwordOtpRequest", null);
    });
  },

  logout(): MaybePromise<void> {
    return withScenario(() => {
      writeJson("otpRequest", null);
      writeJson("passwordOtpRequest", null);
    });
  },
};

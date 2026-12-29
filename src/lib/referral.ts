import { t } from "@/i18n";
import type { PlatformPolicy, ReferralRewardSnapshot } from "@/types/models";

/**
 * Referral codes & invite links (REF-1, D137).
 *
 * One code per user and per business, 5 characters from an unambiguous
 * 31-char alphabet (uppercase + digits without 0/O/1/I/L), unique across both
 * pools (a single namespace, so a code always resolves to one owner), and
 * immutable once assigned. Seeded mock owners are backfilled deterministically
 * from their id so the same code comes back on every load; runtime-created
 * owners get a random code that is checked against the taken set.
 */
const EXCLUDED = new Set(["0", "O", "1", "I", "L"]);
export const REFERRAL_CODE_ALPHABET = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"]
  .filter((char) => !EXCLUDED.has(char))
  .join("");
export const REFERRAL_CODE_LENGTH = 5;

/** Trim, uppercase and drop separators/spaces so pasted codes still match. */
export function normalizeReferralCode(value: string): string {
  return value.trim().toUpperCase().replace(/[\s-]/g, "");
}

export function isValidReferralCodeFormat(value: string): boolean {
  const code = normalizeReferralCode(value);
  return code.length === REFERRAL_CODE_LENGTH && [...code].every((char) => REFERRAL_CODE_ALPHABET.includes(char));
}

function hashSeed(seed: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function codeFromRandom(random: () => number): string {
  let code = "";
  for (let i = 0; i < REFERRAL_CODE_LENGTH; i += 1) {
    code += REFERRAL_CODE_ALPHABET[Math.floor(random() * REFERRAL_CODE_ALPHABET.length)]!;
  }
  return code;
}

/**
 * Stable backfill code for one owner id (`user:<id>` / `business:<id>`).
 * `taken` is consulted salt-by-salt so a collision simply moves to the next
 * deterministic candidate instead of changing anyone else's code.
 */
export function deterministicReferralCode(ownerKey: string, taken: ReadonlySet<string>): string {
  for (let salt = 0; ; salt += 1) {
    const candidate = codeFromRandom(mulberry32(hashSeed(`${ownerKey}:${salt}`)));
    if (!taken.has(candidate)) return candidate;
  }
}

/** Random code for a newly created owner; retries while the candidate is taken. */
export function randomReferralCode(taken: ReadonlySet<string>): string {
  const cryptoObject = typeof crypto !== "undefined" ? crypto : undefined;
  const random = cryptoObject?.getRandomValues
    ? () => {
        const bytes = new Uint32Array(1);
        cryptoObject.getRandomValues(bytes);
        return bytes[0]! / 4294967296;
      }
    : Math.random;
  for (;;) {
    const candidate = codeFromRandom(random);
    if (!taken.has(candidate)) return candidate;
  }
}

/**
 * Public base URL for invite links, from config (`VITE_SITE_URL`) with the
 * current origin as fallback (local dev, PWA shell). Store builds can pin the
 * canonical web URL here so links shared from an installed app still resolve.
 */
export function referralBaseUrl(): string {
  const env = import.meta.env as Record<string, string | undefined>;
  const configured = env.VITE_SITE_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;
  return typeof window !== "undefined" ? window.location.origin : "";
}

export function referralShareUrl(code: string): string {
  return `${referralBaseUrl()}/auth/login?ref=${encodeURIComponent(normalizeReferralCode(code))}`;
}

export interface ReferralSharePayload {
  title: string;
  text: string;
  url: string;
}

/** Short Persian invite message carrying both the `?ref=` link and the written code. */
export function referralSharePayload(code: string): ReferralSharePayload {
  const normalized = normalizeReferralCode(code);
  const url = referralShareUrl(normalized);
  return {
    title: t("referral.shareTitle"),
    text: t("referral.shareText", { url, code: normalized }),
    url,
  };
}

/**
 * A `?ref=` seen on any route (web/PWA page load or an installed-app deep link)
 * is kept as the pending code until a login applies it. It deliberately does
 * not survive a fresh store install — the written code in the share text is
 * the fallback (D137).
 */
const PENDING_KEY = "sarvaght:pendingReferralCode";

export function savePendingReferralCode(code: string): void {
  try {
    const normalized = normalizeReferralCode(code);
    if (normalized) localStorage.setItem(PENDING_KEY, normalized);
  } catch {
    // Storage may be unavailable (private mode); the URL param still works.
  }
}

export function readPendingReferralCode(): string {
  try {
    return normalizeReferralCode(localStorage.getItem(PENDING_KEY) ?? "");
  } catch {
    return "";
  }
}

export function clearPendingReferralCode(): void {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    // Ignore unavailable storage.
  }
}

/** Concrete referral reward settings (REF-2, D138) resolved from any policy shape. */
export interface ReferralRewardSettings extends ReferralRewardSnapshot {
  enabled: boolean;
  maxCouponsPerUser: number;
}

function intInRange(value: number | undefined, fallback: number, min: number, max: number): number {
  if (value === undefined || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

/**
 * Resolve admin-editable reward settings with the D138 defaults (enabled,
 * 20% off the deposit, 2 qualified invites, 1 coupon per user, no Toman cap,
 * discount not limited to commission). Legacy persisted policies that predate
 * the fields therefore behave exactly like the seed policy.
 */
export function referralSettingsFor(policy: PlatformPolicy): ReferralRewardSettings {
  const cap = policy.referralMaxDiscountAmount;
  return {
    enabled: policy.referralRewardsEnabled ?? true,
    discountPercent: intInRange(policy.referralDiscountPercent, 20, 0, 100),
    requiredInvites: intInRange(policy.referralRequiredInvites, 2, 1, 100),
    maxCouponsPerUser: intInRange(policy.referralMaxCouponsPerUser, 1, 0, 100),
    maxDiscountAmount: cap == null || !Number.isFinite(cap) || cap < 0 ? null : Math.round(cap),
    limitToCommission: policy.referralLimitToCommission ?? false,
  };
}

/** Freeze the coupon terms from the settings in force at issuance time. */
export function referralTermsFromSettings(settings: ReferralRewardSettings): ReferralRewardSnapshot {
  return {
    discountPercent: settings.discountPercent,
    maxDiscountAmount: settings.maxDiscountAmount,
    limitToCommission: settings.limitToCommission,
    requiredInvites: settings.requiredInvites,
  };
}

/**
 * Discount in integer Toman for one deposit booking (D138): percent of the
 * full deposit, then the optional Toman cap, then the optional
 * limit-to-commission cap. The result never exceeds the deposit itself.
 */
export function referralDiscountFor(
  depositAmount: number,
  commissionRate: number,
  terms: Pick<ReferralRewardSnapshot, "discountPercent" | "maxDiscountAmount" | "limitToCommission">,
): number {
  const deposit = Math.max(0, Math.round(depositAmount));
  if (deposit === 0) return 0;
  let discount = Math.round((deposit * terms.discountPercent) / 100);
  if (terms.maxDiscountAmount != null) discount = Math.min(discount, terms.maxDiscountAmount);
  if (terms.limitToCommission) {
    const commission = Math.round((deposit * Math.max(0, commissionRate)) / 100);
    discount = Math.min(discount, commission);
  }
  return Math.min(deposit, Math.max(0, discount));
}

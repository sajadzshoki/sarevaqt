import usersJson from "./users.json";
import { readJson, writeJson } from "./store";
import { normalizePhone } from "@/lib/phone";
import { scenarioNow } from "./scenario";
import { shiftSeedIso } from "./bookingFixtures";
import { deterministicReferralCode, isValidReferralCodeFormat, normalizeReferralCode } from "@/lib/referral";
import { generatedUsers } from "./adminDataset";
import type { AdminRolePreset, BusinessMode, Role, Session } from "@/types/models";

export interface MockAccount {
  id: string;
  name: string;
  role: Role;
  cityId: string;
  citySelected?: boolean;
  phone: string;
  businessId?: string | null;
  businessMode?: BusinessMode | null;
  password?: string;
  neighborhoodId?: string | null;
  avatarUrl?: string | null;
  addressText?: string;
  lat?: number | null;
  lng?: number | null;
  active?: boolean;
  /** Account creation time used by first-N campaign eligibility. */
  createdAt?: string;
  /** Immutable 5-char referral code (REF-1); backfilled deterministically for seeds. */
  referralCode?: string;
  /** Optional section permissions for restricted admins; legacy admins are full-access. */
  adminPermissions?: Record<string, "none" | "view" | "edit">;
  /** Role preset the permission map was saved from; undefined for legacy admins. */
  adminRole?: AdminRolePreset;
}

const seedAccounts = usersJson as MockAccount[];

function savedAccounts(): MockAccount[] {
  const saved = readJson<MockAccount[]>("authAccounts", []);
  return Array.isArray(saved) ? saved : [];
}

/**
 * Backfill legacy saved accounts after the seeded cohort, preserving their
 * relative order. The fixed fallback is deterministic and never moves a new
 * saved account ahead of the seeded customers.
 */
function withLegacyCreationTime(account: MockAccount, index: number): MockAccount {
  if (account.createdAt) return account;
  return {
    ...account,
    createdAt: new Date(Date.UTC(2025, 0, 6, 0, 0, index)).toISOString(),
  };
}

export function listMockAccounts(): MockAccount[] {
  const byId = new Map<string, MockAccount>();
  const shiftedSeeds = [...seedAccounts, ...generatedUsers()].map((account) =>
    account.createdAt ? { ...account, createdAt: shiftSeedIso(account.createdAt) } : account);
  for (const account of [...shiftedSeeds, ...savedAccounts()]) {
    const previous = byId.get(account.id);
    byId.set(account.id, account.createdAt || !previous?.createdAt
      ? account
      : { ...account, createdAt: previous.createdAt });
  }
  const accounts = [...byId.values()].map(withLegacyCreationTime);
  // REF-1 backfill: every account owns one stable code. Assignment runs in
  // list order with a taken-set, so existing codes never move and a collision
  // only salts the later deterministic candidate.
  const taken = new Set<string>();
  return accounts.map((account) => {
    const existing = account.referralCode ? normalizeReferralCode(account.referralCode) : "";
    const code = isValidReferralCodeFormat(existing) && !taken.has(existing)
      ? existing
      : deterministicReferralCode(`user:${account.id}`, taken);
    taken.add(code);
    return code === account.referralCode ? account : { ...account, referralCode: code };
  });
}

export function findMockAccountByPhone(phone: string): MockAccount | undefined {
  const normalized = normalizePhone(phone);
  return listMockAccounts().find((account) => normalizePhone(account.phone) === normalized);
}

export function saveMockAccount(account: MockAccount): void {
  const saved = savedAccounts();
  const existing = listMockAccounts().find(
    (item) => item.id === account.id || (account.phone && item.phone === account.phone),
  );
  const next = {
    ...existing,
    ...account,
    createdAt: account.createdAt ?? existing?.createdAt ?? scenarioNow().toISOString(),
  };
  const index = saved.findIndex((item) => item.id === next.id || item.phone === next.phone);
  if (index >= 0) saved[index] = next;
  else saved.push(next);
  writeJson("authAccounts", saved);
}

/** Keep the mock account's server-like profile in sync with session edits. */
export function updateMockAccountProfile(session: Session): void {
  if (!session.userId) return;
  const account = listMockAccounts().find((item) => item.id === session.userId);
  if (!account) return;
  saveMockAccount({
    ...account,
    role: session.role,
    name: session.name ?? account.name,
    phone: session.phone ?? account.phone,
    cityId: session.cityId,
    citySelected: session.citySelected === true,
    neighborhoodId: session.neighborhoodId,
    avatarUrl: session.avatarUrl ?? null,
    addressText: session.addressText ?? "",
    lat: session.lat ?? null,
    lng: session.lng ?? null,
    businessId: session.businessId !== undefined ? session.businessId : account.businessId,
    businessMode: session.businessMode ?? account.businessMode ?? null,
  });
}

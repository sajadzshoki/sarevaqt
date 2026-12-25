import usersJson from "./users.json";
import { readJson, writeJson } from "./store";
import { normalizePhone } from "@/lib/phone";
import type { BusinessMode, Role, Session } from "@/types/models";

export interface MockAccount {
  id: string;
  name: string;
  role: Role;
  cityId: string;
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
}

const seedAccounts = usersJson as MockAccount[];

function savedAccounts(): MockAccount[] {
  const saved = readJson<MockAccount[]>("authAccounts", []);
  return Array.isArray(saved) ? saved : [];
}

export function listMockAccounts(): MockAccount[] {
  const byId = new Map<string, MockAccount>();
  for (const account of [...seedAccounts, ...savedAccounts()]) byId.set(account.id, account);
  return [...byId.values()];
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
  const next = { ...existing, ...account };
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
    cityId: session.cityId,
    neighborhoodId: session.neighborhoodId,
    avatarUrl: session.avatarUrl ?? null,
    addressText: session.addressText ?? "",
    lat: session.lat ?? null,
    lng: session.lng ?? null,
    businessMode: session.businessMode ?? account.businessMode ?? null,
  });
}

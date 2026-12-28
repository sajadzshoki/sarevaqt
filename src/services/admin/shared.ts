import { guestSession } from "@/services/session/defaults";
import { listMockAccounts, type MockAccount } from "@/mocks/authAccounts";
import { readScenario, scenarioDelay } from "@/mocks/scenario";
import { readJson } from "@/mocks/store";
import type { AdminAccess, AdminRolePreset } from "@/types/models";
import type { MaybePromise } from "../types";

export type { AdminAccess, AdminRolePreset };

export function currentSession() {
  return readJson("session", guestSession());
}

export function requireAdmin(): void {
  const session = currentSession();
  if (session.role !== "admin" || !session.userId || session.adminAuthenticated !== true) {
    throw new Error("admin:forbidden");
  }
}

/** Every admin panel section that can carry its own none/view/edit permission. */
export type AdminSection =
  | "overview"
  | "businesses"
  | "users"
  | "bookings"
  | "finance"
  | "referrals"
  | "packages"
  | "campaigns"
  | "locations"
  | "categories"
  | "reviews"
  | "notifications"
  | "home-banner"
  | "content"
  | "app-versions"
  | "feedback"
  | "settings"
  | "admins"
  | "activity";

export const adminSections: AdminSection[] = [
  "overview",
  "businesses",
  "users",
  "bookings",
  "finance",
  "referrals",
  "packages",
  "campaigns",
  "locations",
  "categories",
  "reviews",
  "notifications",
  "home-banner",
  "content",
  "app-versions",
  "feedback",
  "settings",
  "admins",
  "activity",
];


export const adminRolePresets: AdminRolePreset[] = ["super_admin", "operations", "finance", "content", "viewer"];

const presetDefinitions: Record<AdminRolePreset, Partial<Record<AdminSection, AdminAccess>>> = {
  super_admin: {},
  operations: {
    businesses: "edit",
    users: "edit",
    bookings: "edit",
    finance: "view",
    referrals: "view",
    packages: "view",
    campaigns: "edit",
    locations: "edit",
    categories: "edit",
    reviews: "edit",
    notifications: "edit",
    settings: "none",
    admins: "none",
    activity: "view",
  },
  finance: {
    businesses: "view",
    users: "view",
    bookings: "view",
    finance: "edit",
    referrals: "view",
    packages: "edit",
    campaigns: "view",
    locations: "view",
    categories: "none",
    reviews: "view",
    notifications: "view",
    settings: "edit",
    admins: "none",
    activity: "view",
  },
  content: {
    businesses: "view",
    users: "view",
    bookings: "view",
    finance: "none",
    referrals: "none",
    packages: "none",
    campaigns: "edit",
    locations: "view",
    categories: "edit",
    reviews: "edit",
    notifications: "edit",
    "home-banner": "edit",
    content: "edit",
    "app-versions": "edit",
    feedback: "edit",
    settings: "none",
    admins: "none",
    activity: "view",
  },
  viewer: {
    admins: "none",
  },
};

/** Full permission map for a preset; sections a preset does not mention keep the preset default. */
export function presetPermissions(preset: AdminRolePreset): Record<AdminSection, AdminAccess> {
  const overrides = presetDefinitions[preset];
  const fallback = (section: AdminSection): AdminAccess => {
    if (preset === "super_admin") return "edit";
    if (section === "overview") return "view";
    return preset === "viewer" ? "view" : "none";
  };
  return Object.fromEntries(
    adminSections.map((section) => [section, overrides[section] ?? fallback(section)]),
  ) as Record<AdminSection, AdminAccess>;
}

/** The preset a saved map matches exactly, or "custom" when it diverges from every preset. */
export function presetForPermissions(
  permissions: Record<string, AdminAccess> | undefined,
): AdminRolePreset | "custom" {
  if (!permissions) return "super_admin";
  for (const preset of adminRolePresets) {
    const expected = presetPermissions(preset);
    if (adminSections.every((section) => permissions[section] === expected[section])) return preset;
  }
  return "custom";
}

/**
 * Section permissions are enforced at the service boundary. Legacy admins have
 * no permission map and retain the existing full-admin behavior; a saved map
 * can restrict a role without adding a separate role-management UI here.
 */
export function requireAdminSection(section: AdminSection, action: "view" | "edit" = "view"): void {
  requireAdmin();
  const access = adminSectionAccess(currentAccount(), section);
  if (access === "none") throw new Error("admin:forbidden");
  if (action === "edit" && access !== "edit") throw new Error("admin:forbidden");
}

export function currentAccount(): MockAccount | undefined {
  const session = currentSession();
  return listMockAccounts().find((item) => item.id === session.userId);
}

/** Effective access of an account to a section; legacy accounts without a map are full-access. */
export function adminSectionAccess(
  account: MockAccount | undefined,
  section: AdminSection,
): AdminAccess {
  const permission = account?.adminPermissions?.[section];
  if (!account?.adminPermissions || permission === undefined) return "edit";
  return permission;
}

/** Shared admin authorization and scenario behavior for admin-owned domain services. */
export function adminReady<T>(load: () => T, section?: AdminSection, action: "view" | "edit" = "view"): MaybePromise<T> {
  requireAdmin();
  if (section) requireAdminSection(section, action);
  if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
  if (readScenario() === "slow") return scenarioDelay().then(load);
  return load();
}

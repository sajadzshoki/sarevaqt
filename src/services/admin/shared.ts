import { guestSession } from "@/services/session/defaults";
import { listMockAccounts } from "@/mocks/authAccounts";
import { readScenario, scenarioDelay } from "@/mocks/scenario";
import { readJson } from "@/mocks/store";
import type { MaybePromise } from "../types";

export function currentSession() {
  return readJson("session", guestSession());
}

export function requireAdmin(): void {
  const session = currentSession();
  if (session.role !== "admin" || !session.userId || session.adminAuthenticated !== true) {
    throw new Error("admin:forbidden");
  }
}

export type AdminSection = "content" | "app-versions" | "feedback" | "categories";
export type AdminAccess = "none" | "view" | "edit";

/**
 * Section permissions are enforced at the service boundary. Legacy admins have
 * no permission map and retain the existing full-admin behavior; a saved map
 * can restrict a role without adding a separate role-management UI here.
 */
export function requireAdminSection(section: AdminSection, action: "view" | "edit" = "view"): void {
  requireAdmin();
  const session = currentSession();
  const account = listMockAccounts().find((item) => item.id === session.userId);
  const permission = account?.adminPermissions?.[section];
  if (!permission || permission === "none") {
    if (permission === "none") throw new Error("admin:forbidden");
    return;
  }
  if (action === "edit" && permission !== "edit") throw new Error("admin:forbidden");
}

/** Shared admin authorization and scenario behavior for admin-owned domain services. */
export function adminReady<T>(load: () => T, section?: AdminSection, action: "view" | "edit" = "view"): MaybePromise<T> {
  requireAdmin();
  if (section) requireAdminSection(section, action);
  if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
  if (readScenario() === "slow") return scenarioDelay().then(load);
  return load();
}

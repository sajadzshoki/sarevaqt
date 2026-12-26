import { guestSession } from "@/services/session/defaults";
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

/** Shared admin authorization and scenario behavior for admin-owned domain services. */
export function adminReady<T>(load: () => T): MaybePromise<T> {
  requireAdmin();
  if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
  if (readScenario() === "slow") return scenarioDelay().then(load);
  return load();
}

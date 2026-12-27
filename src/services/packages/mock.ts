import { findBusinessDetail } from "@/mocks/businessDirectory";
import { appendLedgerEntries } from "@/mocks/ledgerStore";
import { readPackages, writeBusinessPackages, writePackages } from "@/mocks/packageStore";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import type { BusinessPackage, LedgerEntry, PackageDefinition } from "@/types/models";
import type {
  AssignPackageInput,
  MaybePromise,
  PackageInput,
  PackageService,
} from "../types";
import { adminReady, currentSession, requireAdminSection } from "../admin/shared";
import { currentAssignments, resolveEntitlements } from "./mockShared";

function invalid(message = "package:invalid"): never {
  throw new Error(message);
}

function businessReady<T>(businessId: string, load: () => T): MaybePromise<T> {
  const session = currentSession();
  const isAdmin = session.role === "admin" && Boolean(session.userId) && session.adminAuthenticated === true;
  if (isAdmin) requireAdminSection("packages", "view");
  const isMember = Boolean(session.userId) && session.businessId === businessId
    && (session.role === "business" || session.role === "staff");
  if (!isAdmin && !isMember) throw new Error("package:forbidden");
  if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
  if (readScenario() === "slow") return scenarioDelay().then(load);
  return load();
}

function validateInput(input: PackageInput): string[] {
  if (!input.name.trim() || !Number.isInteger(input.price) || input.price < 0
    || !Number.isInteger(input.durationDays) || input.durationDays <= 0) invalid();
  if (input.limits.maxServices !== undefined
    && (!Number.isInteger(input.limits.maxServices) || input.limits.maxServices <= 0)) {
    invalid("package:invalid_limit");
  }
  return [...new Set(input.featureFlags.map((flag) => flag.trim()).filter(Boolean))];
}

function ensureSaleLedger(assignment: BusinessPackage, definition?: PackageDefinition): void {
  const price = assignment.packagePrice ?? definition?.price;
  if (price == null) return;
  const entry: LedgerEntry = {
    id: `package-sale:${assignment.id}`,
    businessId: assignment.businessId,
    packageId: assignment.packageId,
    type: "package_sale",
    // The business pays the package sale; packageSales reports its absolute amount.
    amount: -price,
    status: "settled",
    createdAt: assignment.createdAt,
  };
  appendLedgerEntries([entry]);
}

export const mockPackageService: PackageService = {
  list(): MaybePromise<PackageDefinition[]> {
    return adminReady(() => readScenario() === "empty" ? [] : readPackages(), "packages", "view");
  },

  save(input: PackageInput): MaybePromise<PackageDefinition[]> {
    return adminReady(() => {
      const featureFlags = validateInput(input);
      const current = readPackages();
      const existing = input.id ? current.find((item) => item.id === input.id) : undefined;
      if (input.id && !existing) invalid("package:not_found");
      const definition: PackageDefinition = {
        id: existing?.id ?? `package-${Date.now()}`,
        name: input.name.trim(),
        price: input.price,
        durationDays: input.durationDays,
        limits: { ...input.limits },
        featureFlags,
        active: input.active ?? existing?.active ?? true,
        createdAt: existing?.createdAt ?? scenarioNow().toISOString(),
      };
      writePackages(existing
        ? current.map((item) => item.id === definition.id ? definition : item)
        : [...current, definition]);
      return readPackages();
    }, "packages", "edit");
  },

  listAssignments(): MaybePromise<BusinessPackage[]> {
    return adminReady(() => readScenario() === "empty" ? [] : currentAssignments(), "packages", "view");
  },

  getAssignments(businessId: string): MaybePromise<BusinessPackage[]> {
    return businessReady(businessId, () => readScenario() === "empty"
      ? []
      : currentAssignments().filter((assignment) => assignment.businessId === businessId));
  },

  assign(input: AssignPackageInput): MaybePromise<BusinessPackage> {
    return adminReady(() => {
      const businessId = input.businessId.trim();
      const packageId = input.packageId.trim();
      if (!businessId || !packageId) invalid();
      const saleKey = input.idempotencyKey?.trim() || undefined;
      const current = currentAssignments();
      const keyed = saleKey
        ? current.find((item) => item.saleKey === saleKey)
        : undefined;
      if (keyed) {
        if (keyed.businessId !== businessId || keyed.packageId !== packageId) {
          invalid("package:idempotency_conflict");
        }
        ensureSaleLedger(keyed, readPackages().find((item) => item.id === packageId));
        return keyed;
      }

      const definition = readPackages().find((item) => item.id === packageId);
      if (!definition) invalid("package:not_found");
      if (!definition.active) invalid("package:inactive");
      if (!findBusinessDetail(businessId)) invalid("package:business_not_found");

      // An active assignment is also the idempotency fallback for older clients
      // that do not send a retry key. A new sale is possible after expiry.
      const active = current.find((item) =>
        item.businessId === businessId && item.packageId === packageId && item.status === "active");
      if (active) {
        ensureSaleLedger(active, definition);
        return active;
      }

      const now = scenarioNow();
      const createdAt = now.toISOString();
      const assignment: BusinessPackage = {
        id: `business-package-${businessId}-${packageId}-${now.getTime()}`,
        businessId,
        packageId,
        packageName: definition.name,
        packagePrice: definition.price,
        saleKey,
        status: "active",
        createdAt,
        expiresAt: new Date(now.getTime() + definition.durationDays * 24 * 60 * 60 * 1000).toISOString(),
      };
      writeBusinessPackages([...current, assignment]);
      ensureSaleLedger(assignment, definition);
      return assignment;
    }, "packages", "edit");
  },

  getEntitlements(businessId: string) {
    return businessReady(businessId, () => {
      if (readScenario() === "empty") {
        return { businessId, features: [], limits: {}, assignments: [] };
      }
      return resolveEntitlements(businessId);
    });
  },
};

import { readJson, writeJson } from "./store";
import type { BusinessPackage, PackageDefinition } from "@/types/models";

/**
 * Preview catalog (D145): a mock tier matrix following the D56 shape rules
 * (integer Toman price, durationDays, optional maxServices limit, free-form
 * feature flags). It exists so the admin and business package pages can be
 * reviewed; final contents remain OQ-17. Stored admin edits always win, and
 * an explicitly saved empty list stays empty.
 */
export const seedPackages: PackageDefinition[] = [
  {
    id: "package-basic",
    name: "پایه",
    price: 0,
    durationDays: 365,
    limits: { maxServices: 5 },
    featureFlags: ["online_booking"],
    active: true,
    createdAt: "2026-01-01T09:00:00+03:30",
  },
  {
    id: "package-pro",
    name: "حرفه‌ای",
    price: 490000,
    durationDays: 30,
    limits: { maxServices: 25 },
    featureFlags: ["online_booking", "staff_management", "advanced_reports", "campaigns"],
    active: true,
    createdAt: "2026-01-01T09:00:00+03:30",
  },
  {
    id: "package-premium",
    name: "ویژه",
    price: 1990000,
    durationDays: 30,
    limits: { maxServices: 100 },
    featureFlags: ["online_booking", "staff_management", "advanced_reports", "campaigns", "priority_support"],
    active: true,
    createdAt: "2026-01-01T09:00:00+03:30",
  },
  {
    id: "package-summer",
    name: "تابستانه",
    price: 290000,
    durationDays: 90,
    limits: { maxServices: 15 },
    featureFlags: ["online_booking", "campaigns"],
    active: false,
    createdAt: "2026-01-01T09:00:00+03:30",
  },
];

/** Preview assignments: the demo salon holds an active pro package plus an expired basic one. */
export const seedBusinessPackages: BusinessPackage[] = [
  {
    id: "assignment-aria-pro",
    businessId: "aria-beauty",
    packageId: "package-pro",
    packageName: "حرفه‌ای",
    packagePrice: 490000,
    status: "active",
    expiresAt: "2027-06-01T09:00:00+03:30",
    createdAt: "2026-05-01T09:00:00+03:30",
  },
  {
    id: "assignment-aria-basic",
    businessId: "aria-beauty",
    packageId: "package-basic",
    packageName: "پایه",
    packagePrice: 0,
    status: "expired",
    expiresAt: "2026-04-01T09:00:00+03:30",
    createdAt: "2025-04-01T09:00:00+03:30",
  },
  {
    id: "assignment-sport-premium",
    businessId: "sport-life",
    packageId: "package-premium",
    packageName: "ویژه",
    packagePrice: 1990000,
    status: "active",
    expiresAt: "2027-03-01T09:00:00+03:30",
    createdAt: "2026-02-01T09:00:00+03:30",
  },
];

export function readPackages(): PackageDefinition[] {
  const stored = readJson<PackageDefinition[] | null>("packages", null);
  return stored ?? structuredClone(seedPackages);
}

export function writePackages(packages: PackageDefinition[]): void {
  writeJson("packages", packages);
}

export function readBusinessPackages(): BusinessPackage[] {
  const stored = readJson<BusinessPackage[] | null>("businessPackages", null);
  return stored ?? structuredClone(seedBusinessPackages);
}

export function writeBusinessPackages(assignments: BusinessPackage[]): void {
  writeJson("businessPackages", assignments);
}

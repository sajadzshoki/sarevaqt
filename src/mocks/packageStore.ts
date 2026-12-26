import { readJson, writeJson } from "./store";
import type { BusinessPackage, PackageDefinition } from "@/types/models";

/** Deliberately empty: package contents are OQ-17 and are never seeded here. */
export function readPackages(): PackageDefinition[] {
  return readJson<PackageDefinition[]>("packages", []);
}

export function writePackages(packages: PackageDefinition[]): void {
  writeJson("packages", packages);
}

export function readBusinessPackages(): BusinessPackage[] {
  return readJson<BusinessPackage[]>("businessPackages", []);
}

export function writeBusinessPackages(assignments: BusinessPackage[]): void {
  writeJson("businessPackages", assignments);
}

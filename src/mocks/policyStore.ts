import policyJson from "./policy.json";
import { readJson, writeJson } from "./store";
import type { PlatformPolicy } from "@/types/models";

const seedPolicy = policyJson as PlatformPolicy;

/** Platform policy is editable mock data; bookings snapshot it when they are created. */
export function readPolicy(): PlatformPolicy {
  return { ...seedPolicy, businessDocumentRequired: false, ...readJson<Partial<PlatformPolicy>>("policy", {}) };
}

export function writePolicy(policy: PlatformPolicy): void {
  writeJson("policy", policy);
}

import type { BusinessMode } from "@/types/models";
import { readJson, writeJson } from "./store";

const key = (businessId: string) => `businessMode:${businessId}`;

export function readBusinessMode(businessId: string, fallback: BusinessMode): BusinessMode {
  return readJson<BusinessMode | null>(key(businessId), null) ?? fallback;
}

export function writeBusinessMode(businessId: string, mode: BusinessMode): void {
  writeJson(key(businessId), mode);
}

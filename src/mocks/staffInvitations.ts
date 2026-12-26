import type { StaffInvitation } from "@/types/models";
import { readJson, writeJson } from "./store";

/** Internal mock record; OTP is deliberately not part of the public StaffInvitation type. */
export interface StaffInvitationRecord extends StaffInvitation {
  code: string;
}

const STORAGE_KEY = "staffInvitations";
let sequence = 0;

export function nextInvitationId(prefix: string): string {
  sequence += 1;
  return `${prefix}-${Date.now()}-${sequence}`;
}

export function readStaffInvitations(): StaffInvitationRecord[] {
  const value = readJson<unknown>(STORAGE_KEY, []);
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is StaffInvitationRecord => {
    if (!item || typeof item !== "object") return false;
    const record = item as Partial<StaffInvitationRecord>;
    return typeof record.id === "string" && typeof record.requestId === "string"
      && typeof record.businessId === "string" && typeof record.staffId === "string"
      && typeof record.phone === "string" && typeof record.code === "string";
  });
}

export function writeStaffInvitations(records: readonly StaffInvitationRecord[]): void {
  writeJson(STORAGE_KEY, records);
}

export function findStaffInvitation(requestId: string): StaffInvitationRecord | undefined {
  return readStaffInvitations().find((record) => record.requestId === requestId);
}

export function publicInvitation(record: StaffInvitationRecord, includeDemoCode = false) {
  const { code, ...invitation } = record;
  return {
    ...invitation,
    ...(includeDemoCode ? { demoCode: code } : {}),
  };
}

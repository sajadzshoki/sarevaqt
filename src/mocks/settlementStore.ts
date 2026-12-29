import { readJson, writeJson } from "./store";
import type { SettlementRecord, SettlementRequest, SettlementReversalRecord } from "@/types/models";

/** Append-only external-payment records; accounting ledger entries remain unchanged. */
export function readSettlements(): SettlementRecord[] {
  const stored = readJson<SettlementRecord[]>("settlements", []);
  return Array.isArray(stored) ? stored : [];
}

export function writeSettlements(records: SettlementRecord[]): void {
  writeJson("settlements", records);
}

export function readSettlementReversals(): SettlementReversalRecord[] {
  const stored = readJson<SettlementReversalRecord[]>("settlementReversals", []);
  return Array.isArray(stored) ? stored : [];
}

export function writeSettlementReversals(records: SettlementReversalRecord[]): void {
  writeJson("settlementReversals", records);
}

/** Owner-submitted payout requests (D143); fulfilled by an admin settlement. */
export function readSettlementRequests(): SettlementRequest[] {
  const stored = readJson<SettlementRequest[]>("settlementRequests", []);
  return Array.isArray(stored) ? stored : [];
}

export function writeSettlementRequests(requests: SettlementRequest[]): void {
  writeJson("settlementRequests", requests);
}

/** The business's open (pending) request, newest first wins. */
export function pendingSettlementRequest(businessId: string): SettlementRequest | null {
  const pending = readSettlementRequests()
    .filter((request) => request.businessId === businessId && request.status === "pending")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return pending[0] ?? null;
}

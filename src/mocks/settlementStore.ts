import { readJson, writeJson } from "./store";
import type { SettlementRecord, SettlementReversalRecord } from "@/types/models";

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

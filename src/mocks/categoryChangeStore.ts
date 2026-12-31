import { readJson, writeJson } from "./store";
import { scenarioNow } from "./scenario";
import type { BusinessDetail } from "@/types/models";

export type CategoryChangeStatus = "pending" | "approved" | "rejected" | "replaced";

export interface CategoryChangeRequest {
  id: string;
  businessId: string;
  fromCategory: string;
  toCategory: string;
  status: CategoryChangeStatus;
  rejectionReason?: string;
  requestedBy: string;
  createdAt: string;
  reviewedAt?: string;
}

const KEY = "categoryChangeRequests";

export function readCategoryChangeRequests(): CategoryChangeRequest[] {
  const rows = readJson<CategoryChangeRequest[]>(KEY, []);
  return Array.isArray(rows) ? rows : [];
}

export function writeCategoryChangeRequests(rows: CategoryChangeRequest[]): void {
  writeJson(KEY, rows);
}

export function latestCategoryChange(businessId: string): CategoryChangeRequest | undefined {
  return readCategoryChangeRequests()
    .filter((item) => item.businessId === businessId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))[0];
}

export function pendingCategoryChange(businessId: string): CategoryChangeRequest | undefined {
  return readCategoryChangeRequests().find((item) => item.businessId === businessId && item.status === "pending");
}

export function ownerCategoryChange(businessId: string): BusinessDetail["categoryChange"] {
  const latest = latestCategoryChange(businessId);
  if (latest?.status === "pending") {
    return { id: latest.id, status: "pending", requestedCategory: latest.toCategory };
  }
  if (latest?.status === "rejected") {
    return {
      id: latest.id,
      status: "rejected",
      requestedCategory: latest.toCategory,
      rejectionReason: latest.rejectionReason ?? "",
    };
  }
  return undefined;
}

export function replacePendingCategoryChanges(businessId: string): CategoryChangeRequest | undefined {
  const pending = pendingCategoryChange(businessId);
  if (!pending) return undefined;
  const next = readCategoryChangeRequests().map((item) =>
    item.id === pending.id
      ? { ...item, status: "replaced" as const, reviewedAt: scenarioNow().toISOString() }
      : item);
  writeCategoryChangeRequests(next);
  return { ...pending, status: "replaced", reviewedAt: scenarioNow().toISOString() };
}

export function createCategoryChangeRequest(input: {
  businessId: string;
  fromCategory: string;
  toCategory: string;
  requestedBy: string;
}): CategoryChangeRequest {
  replacePendingCategoryChanges(input.businessId);
  const request: CategoryChangeRequest = {
    id: `cchg-${Date.now()}`,
    businessId: input.businessId,
    fromCategory: input.fromCategory,
    toCategory: input.toCategory,
    status: "pending",
    requestedBy: input.requestedBy,
    createdAt: scenarioNow().toISOString(),
  };
  writeCategoryChangeRequests([...readCategoryChangeRequests(), request]);
  return request;
}

export function reviewCategoryChange(
  requestId: string,
  status: "approved" | "rejected",
  reason?: string,
): CategoryChangeRequest {
  const current = readCategoryChangeRequests().find((item) => item.id === requestId);
  if (!current) throw new Error("admin:not_found");
  if (current.status !== "pending") throw new Error("admin:category_change_not_pending");
  if (status === "rejected" && !reason?.trim()) throw new Error("admin:rejection_reason_required");
  const updated: CategoryChangeRequest = {
    ...current,
    status,
    ...(status === "rejected" ? { rejectionReason: reason!.trim() } : {}),
    reviewedAt: scenarioNow().toISOString(),
  };
  writeCategoryChangeRequests(readCategoryChangeRequests().map((item) => item.id === requestId ? updated : item));
  return updated;
}

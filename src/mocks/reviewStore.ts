import seedReviews from "./reviews.json";
import businessCustomersJson from "./business-customers.json";
import { readJson, writeJson } from "./store";
import type { BusinessCustomer, ProfileReview } from "@/types/models";

export type StoredReview = ProfileReview & {
  customerId: string;
  customerName?: string;
  customerAvatarUrl?: string;
};

export function readStoredReviews(): StoredReview[] {
  return readJson<StoredReview[]>("reviews", seedReviews as StoredReview[]);
}

export function writeStoredReviews(reviews: StoredReview[]): void {
  writeJson("reviews", reviews);
}

export interface ReviewModeration {
  hidden: boolean;
  reason?: string;
  at?: string;
}

/** Admin moderation overrides keyed by review id; seeded reviews are never rewritten. */
export function readReviewModeration(): Record<string, ReviewModeration> {
  const stored = readJson<Record<string, ReviewModeration>>("reviewModeration", {});
  return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
}

export function writeReviewModeration(map: Record<string, ReviewModeration>): void {
  writeJson("reviewModeration", map);
}

export function readBusinessCustomers(): BusinessCustomer[] {
  const stored = readJson<BusinessCustomer[]>("businessCustomers", []);
  const byId = new Map<string, BusinessCustomer>();
  for (const customer of [...(businessCustomersJson as BusinessCustomer[]), ...stored]) {
    byId.set(customer.id, customer);
  }
  return [...byId.values()];
}

export function writeBusinessCustomers(customers: BusinessCustomer[]): void {
  writeJson("businessCustomers", customers);
}

import seedReviews from "./reviews.json";
import businessCustomersJson from "./business-customers.json";
import { readJson, writeJson } from "./store";
import { shiftSeedIso } from "./bookingFixtures";
import type { BusinessCustomer, ProfileReview } from "@/types/models";

export type StoredReview = ProfileReview & {
  customerId: string;
  customerName?: string;
  customerAvatarUrl?: string;
};

const seedReviewById = new Map((seedReviews as StoredReview[]).map((review) => [review.id, review]));

export function readStoredReviews(): StoredReview[] {
  const reviews = readJson<StoredReview[]>("reviews", seedReviews as StoredReview[]);
  return reviews.map((review) => {
    const seed = seedReviewById.get(review.id);
    return seed ? { ...review, createdAt: shiftSeedIso(seed.createdAt) } : review;
  });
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
  const shiftedSeeds = (businessCustomersJson as BusinessCustomer[]).map((customer) => ({
    ...customer,
    createdAt: shiftSeedIso(customer.createdAt),
  }));
  for (const customer of [...shiftedSeeds, ...stored]) {
    byId.set(customer.id, customer);
  }
  return [...byId.values()];
}

export function writeBusinessCustomers(customers: BusinessCustomer[]): void {
  writeJson("businessCustomers", customers);
}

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

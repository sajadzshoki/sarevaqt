import { reviewService } from "@/services";
import type { BusinessReview } from "@/types/models";
import { createResource, useResource, type Resource } from "./resource";

const cache = new Map<string, Resource<BusinessReview[]>>();

/** Public reviews for a business; the profile's private list remains separate. */
export function useBusinessReviews(businessId: string): BusinessReview[] {
  let resource = cache.get(businessId);
  if (!resource) {
    resource = createResource(() => reviewService.listForBusiness(businessId));
    cache.set(businessId, resource);
  }
  return useResource(resource);
}

import { reviewService } from "@/services";
import type { BusinessReview } from "@/types/models";
import { reviewCacheRevision } from "@/lib/reviewCache";
import { createResource, useResource, type Resource } from "./resource";

const cache = new Map<string, Resource<BusinessReview[]>>();

/** Public reviews for a business; the profile's private list remains separate. */
export function useBusinessReviews(businessId: string, revision = 0): BusinessReview[] {
  const key = `${businessId}:${reviewCacheRevision()}:${revision}`;
  let resource = cache.get(key);
  if (!resource) {
    resource = createResource(() => reviewService.listForBusiness(businessId));
    cache.set(key, resource);
  }
  return useResource(resource);
}

import { businessService } from "@/services";
import type { BusinessDetail } from "@/types/models";
import { createResource, useResource, type Resource } from "./resource";

const cache = new Map<string, Resource<BusinessDetail | null>>();

/** Detail page payload; `null` when the business has no page. */
export function useBusinessDetail(id: string): BusinessDetail | null {
  let resource = cache.get(id);
  if (!resource) {
    resource = createResource(() => businessService.getBusinessDetail(id));
    cache.set(id, resource);
  }
  return useResource(resource);
}

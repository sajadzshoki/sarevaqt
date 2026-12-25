import { businessService } from "@/services";
import { businessCacheRevision } from "@/lib/businessCache";
import type { BusinessDetail } from "@/types/models";
import { createResource, useResource, type Resource } from "./resource";

const cache = new Map<string, Resource<BusinessDetail | null>>();

/** Detail page payload; `null` when the business has no page. */
export function useBusinessDetail(id: string): BusinessDetail | null {
  const key = `${id}:${businessCacheRevision()}`;
  let resource = cache.get(key);
  if (!resource) {
    resource = createResource(() => businessService.getBusinessDetail(id));
    cache.set(key, resource);
  }
  return useResource(resource);
}

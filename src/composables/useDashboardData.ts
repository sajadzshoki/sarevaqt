import { dashboardService } from "@/services";
import { businessCacheRevision } from "@/lib/businessCache";
import type { DashboardData } from "@/types/models";
import { useSession } from "./session";
import { createResource, useResource, type Resource } from "./resource";

const cache = new Map<string, Resource<DashboardData>>();

/** Business-management payload; dates are re-based to the scenario's "today". */
export function useDashboardData(): DashboardData {
  const { session } = useSession();
  const key = `${session.userId ?? "guest"}:${session.role}:${session.businessId ?? ""}:${businessCacheRevision()}`;
  let resource = cache.get(key);
  if (!resource) {
    resource = createResource(() => dashboardService.getDashboard());
    cache.set(key, resource);
  }
  return useResource(resource);
}

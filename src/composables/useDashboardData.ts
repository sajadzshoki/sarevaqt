import { dashboardService } from "@/services";
import type { DashboardData } from "@/types/models";
import { createResource, useResource, type Resource } from "./resource";

const resource: Resource<DashboardData> = createResource(() => dashboardService.getDashboard());

/** Business-management payload; dates are re-based to the scenario's "today". */
export function useDashboardData(): DashboardData {
  return useResource(resource);
}

import type { DashboardData } from "@/types/models";
import type { DashboardService } from "../types";

export const apiDashboardService: DashboardService = {
  async getDashboard(): Promise<DashboardData> {
    const response = await fetch("/api/dashboard");
    if (!response.ok) throw new Error(`dashboard: ${response.status}`);
    return (await response.json()) as DashboardData;
  },
};

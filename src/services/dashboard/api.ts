import type { DashboardData } from "@/types/models";
import type { DashboardService } from "../types";
import { apiRequest } from "../http";

export const apiDashboardService: DashboardService = {
  getDashboard(): Promise<DashboardData> {
    return apiRequest("/dashboard");
  },
};

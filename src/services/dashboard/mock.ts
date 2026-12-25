import dashboardJson from "@/mocks/dashboard.json";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import type { DashboardData } from "@/types/models";
import type { DashboardService, MaybePromise } from "../types";

const base = dashboardJson as DashboardData;
const dayKeyFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" });

/** Moves a seeded timestamp onto the scenario's "today" (Asia/Tehran), keeping its time. */
function onToday(seededIso: string, serverTime: string): string {
  const day = dayKeyFormat.format(new Date(serverTime));
  return `${day}T${seededIso.slice(11, 19)}+03:30`;
}

function payload(): DashboardData {
  // "Today" comes from the payload's serverTime (D12); the dev panel can pin it.
  const serverTime = scenarioNow().toISOString();
  const data: DashboardData = {
    ...base,
    serverTime,
    latestAppointments: base.latestAppointments.map((appointment) => ({
      ...appointment,
      startsAt: onToday(appointment.startsAt, serverTime),
    })),
  };
  if (readScenario() === "empty") {
    return {
      ...data,
      hasUnreadNotifications: false,
      income: { ...data.income, amount: 0, growthPercent: 0, monthlySeries: [] },
      today: { total: 0, pending: 0, completed: 0, cancelled: 0 },
      latestAppointments: [],
    };
  }
  return data;
}

export const mockDashboardService: DashboardService = {
  getDashboard(): MaybePromise<DashboardData> {
    if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
    if (readScenario() === "slow") return scenarioDelay().then(payload);
    return payload();
  },
};

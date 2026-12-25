import { findBusinessDetail } from "@/mocks/businessDirectory";
import { readBusinessMode } from "@/mocks/modeStore";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import type { BusinessDetail } from "@/types/models";
import type { BusinessService, MaybePromise } from "../types";

function payload(detail: BusinessDetail): BusinessDetail {
  const mode = readBusinessMode(detail.id, detail.mode ?? "booking");
  if (readScenario() === "empty") {
    return { ...detail, mode, services: [], amenities: [], serviceCount: 0, about: "" };
  }
  return {
    ...detail,
    mode,
    // Appointment collections are exposed only by the authorized management API.
    bookings: [],
    serverTime: scenarioNow().toISOString(),
  };
}

export const mockBusinessService: BusinessService = {
  getBusinessDetail(id: string): MaybePromise<BusinessDetail | null> {
    const detail = findBusinessDetail(id);
    if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
    if (readScenario() === "slow") return scenarioDelay().then(() => (detail ? payload(detail) : null));
    return detail ? payload(detail) : null;
  },
};

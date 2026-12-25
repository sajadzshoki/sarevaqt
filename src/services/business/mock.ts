import { findBusinessDetail } from "@/mocks/businessDirectory";
import { readBookings } from "@/mocks/bookingStore";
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
    bookings: [...(detail.bookings ?? []), ...readBookings().filter((booking) => booking.businessId === detail.id)],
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

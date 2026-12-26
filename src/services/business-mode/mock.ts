import { findBusinessDetail } from "@/mocks/businessDirectory";
import { readBookings } from "@/mocks/bookingStore";
import { readBusinessMode, writeBusinessMode } from "@/mocks/modeStore";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import { readJson } from "@/mocks/store";
import { businessAccess } from "@/lib/businessAccess";
import { invalidateBusinessCache } from "@/lib/businessCache";
import { getBusinessModeStatus } from "@/lib/businessMode";
import { invalidateHomeCache } from "@/lib/homeCache";
import type { BusinessDetail, BusinessMode, BusinessModeStatus } from "@/types/models";
import type { BusinessModeService, MaybePromise } from "../types";
import { guestSession } from "../session/defaults";

function detail(businessId: string): BusinessDetail | null {
  const base = findBusinessDetail(businessId);
  if (!base) return null;
  const mode = readBusinessMode(base.id, base.mode ?? "booking");
  if (readScenario() === "empty") {
    return { ...base, mode, services: [], scheduleRules: [], bookings: [] };
  }
  const bookings = [
    ...(base.bookings ?? []),
    ...readBookings().filter((booking) => booking.businessId === base.id),
  ];
  return { ...base, mode, bookings, serverTime: scenarioNow().toISOString() };
}

function status(businessId: string): BusinessModeStatus {
  const value = detail(businessId);
  if (!value) throw new Error("business_mode:not_found");
  const session = readJson("session", guestSession());
  if (!businessAccess(value, session).owner) throw new Error("business_mode:forbidden");
  return getBusinessModeStatus(value, scenarioNow());
}

function unavailable(businessId: string): MaybePromise<BusinessModeStatus> {
  if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
  if (readScenario() === "slow") return scenarioDelay().then(() => status(businessId));
  return status(businessId);
}

export const mockBusinessModeService: BusinessModeService = {
  getStatus(businessId: string): MaybePromise<BusinessModeStatus> {
    return unavailable(businessId);
  },

  updateMode(businessId: string, mode: BusinessMode): MaybePromise<BusinessModeStatus> {
    if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
    if (readScenario() === "slow") {
      return scenarioDelay().then(() => update(businessId, mode));
    }
    return update(businessId, mode);
  },
};

function update(businessId: string, mode: BusinessMode): BusinessModeStatus {
  const current = status(businessId);
  if (current.mode === mode) return current;
  if (mode === "booking" && !current.canSwitchToBooking) {
    throw new Error("business_mode:booking_requirements");
  }
  if (mode === "showcase" && !current.canSwitchToShowcase) {
    throw new Error("business_mode:future_bookings");
  }
  writeBusinessMode(businessId, mode);
  invalidateBusinessCache();
  invalidateHomeCache();
  return status(businessId);
}

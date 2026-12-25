import businessJson from "@/mocks/business.json";
import { readBusinessMode, writeBusinessMode } from "@/mocks/modeStore";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import { getBusinessModeStatus } from "@/lib/businessMode";
import { invalidateHomeCache } from "@/lib/homeCache";
import type { BusinessDetail, BusinessMode, BusinessModeStatus } from "@/types/models";
import type { BusinessModeService, MaybePromise } from "../types";

const base = businessJson as BusinessDetail;

function detail(): BusinessDetail {
  const mode = readBusinessMode(base.id, base.mode ?? "booking");
  if (readScenario() === "empty") {
    return { ...base, mode, services: [], scheduleRules: [], bookings: [] };
  }
  return { ...base, mode, bookings: base.bookings ?? [] };
}

function status(): BusinessModeStatus {
  return getBusinessModeStatus(detail(), scenarioNow());
}

function unavailable(): MaybePromise<BusinessModeStatus> {
  if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
  if (readScenario() === "slow") return scenarioDelay().then(status);
  return status();
}

export const mockBusinessModeService: BusinessModeService = {
  getStatus(businessId: string): MaybePromise<BusinessModeStatus> {
    if (businessId !== base.id) return Promise.reject(new Error("business_mode:not_found"));
    return unavailable();
  },

  updateMode(businessId: string, mode: BusinessMode): MaybePromise<BusinessModeStatus> {
    if (businessId !== base.id) return Promise.reject(new Error("business_mode:not_found"));
    if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
    if (readScenario() === "slow") {
      return scenarioDelay().then(() => update(businessId, mode));
    }
    return update(businessId, mode);
  },
};

function update(businessId: string, mode: BusinessMode): BusinessModeStatus {
  const current = status();
  if (current.mode === mode) return current;
  if (mode === "booking" && !current.canSwitchToBooking) {
    throw new Error("business_mode:booking_requirements");
  }
  if (mode === "showcase" && !current.canSwitchToShowcase) {
    throw new Error("business_mode:future_bookings");
  }
    writeBusinessMode(businessId, mode);
    invalidateHomeCache();
    return status();
}

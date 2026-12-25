import { findBusinessDetail } from "@/mocks/businessDirectory";
import { readBookings } from "@/mocks/bookingStore";
import { readBusinessMode } from "@/mocks/modeStore";
import { readJson } from "@/mocks/store";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import { businessBookings } from "@/lib/businessAccess";
import { projectBusinessPrivacy } from "@/lib/businessPrivacy";
import type { BusinessDetail, Session } from "@/types/models";
import type { BusinessService, MaybePromise } from "../types";
import { guestSession } from "../session/defaults";

function currentSession(): Session {
  return readJson<Session>("session", guestSession());
}

function payload(detail: BusinessDetail): BusinessDetail {
  const mode = readBusinessMode(detail.id, detail.mode ?? "booking");
  const empty = readScenario() === "empty";
  const base: BusinessDetail = {
    ...detail,
    mode,
    services: empty ? [] : detail.services,
    amenities: empty ? [] : detail.amenities,
    serviceCount: empty ? 0 : detail.serviceCount,
    about: empty ? "" : detail.about,
    // Appointment collections are exposed only by the authorized management API.
    bookings: [],
    serverTime: scenarioNow().toISOString(),
  };
  const session = currentSession();
  const bookings = businessBookings(detail, readBookings());
  return projectBusinessPrivacy(base, session, bookings);
}

export const mockBusinessService: BusinessService = {
  getBusinessDetail(id: string): MaybePromise<BusinessDetail | null> {
    const detail = findBusinessDetail(id);
    if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
    if (readScenario() === "slow") return scenarioDelay().then(() => (detail ? payload(detail) : null));
    return detail ? payload(detail) : null;
  },
};

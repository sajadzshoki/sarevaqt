import businessJson from "@/mocks/business.json";
import { readBusinessMode } from "@/mocks/modeStore";
import { readScenario, scenarioDelay } from "@/mocks/scenario";
import type { BusinessDetail } from "@/types/models";
import type { BusinessService, MaybePromise } from "../types";

const base = businessJson as BusinessDetail;

function payload(): BusinessDetail {
  const mode = readBusinessMode(base.id, base.mode ?? "booking");
  if (readScenario() === "empty") {
    return { ...base, mode, services: [], amenities: [], serviceCount: 0, about: "", reviewCount: 0 };
  }
  return { ...base, mode };
}

export const mockBusinessService: BusinessService = {
  getBusinessDetail(id: string): MaybePromise<BusinessDetail | null> {
    if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
    if (readScenario() === "slow") return scenarioDelay().then(() => (id === base.id ? payload() : null));
    return id === base.id ? payload() : null;
  },
};

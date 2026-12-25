import businessJson from "@/mocks/business.json";
import extraJson from "@/mocks/business-extra.json";
import showcaseJson from "@/mocks/business-showcase.json";
import { readBusinessMode } from "@/mocks/modeStore";
import { readScenario, scenarioDelay } from "@/mocks/scenario";
import type { BusinessDetail } from "@/types/models";
import type { BusinessService, MaybePromise } from "../types";

const base = businessJson as BusinessDetail;
const showcase = showcaseJson as BusinessDetail;
const extra = extraJson as BusinessDetail[];

function payload(detail: BusinessDetail): BusinessDetail {
  const mode = readBusinessMode(detail.id, detail.mode ?? "booking");
  if (readScenario() === "empty") {
    return { ...detail, mode, services: [], amenities: [], serviceCount: 0, about: "" };
  }
  return { ...detail, mode };
}

export const mockBusinessService: BusinessService = {
  getBusinessDetail(id: string): MaybePromise<BusinessDetail | null> {
    const detail = id === base.id
      ? base
      : id === showcase.id
        ? showcase
        : extra.find((item) => item.id === id) ?? null;
    if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
    if (readScenario() === "slow") return scenarioDelay().then(() => (detail ? payload(detail) : null));
    return detail ? payload(detail) : null;
  },
};

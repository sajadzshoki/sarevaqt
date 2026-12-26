import { contentPageBySlug } from "@/mocks/contentStore";
import { readSupportContent } from "@/mocks/supportStore";
import { readScenario, scenarioDelay } from "@/mocks/scenario";
import type { ContentPage } from "@/types/models";
import type { ContentService, MaybePromise } from "../types";

export const mockContentService: ContentService = {
  getPage(slug): MaybePromise<ContentPage | null> {
    if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
    if (readScenario() === "slow") return scenarioDelay().then(() => contentPageBySlug(slug));
    return contentPageBySlug(slug);
  },
  getSupport() {
    if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
    if (readScenario() === "slow") return scenarioDelay().then(() => readSupportContent());
    return readSupportContent();
  },
};

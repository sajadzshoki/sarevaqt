import { readFeedbackCategories, writeFeedbackItem } from "@/mocks/feedbackStore";
import { readJson } from "@/mocks/store";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import { guestSession } from "@/services/session/defaults";
import type { FeedbackItem, Session } from "@/types/models";
import type { CreateFeedbackInput, FeedbackService, MaybePromise } from "../types";

function currentSession(): Session {
  return readJson<Session>("session", guestSession());
}

function requireUser(): Session {
  const session = currentSession();
  if (session.role === "guest" || !session.userId) throw new Error("feedback:login_required");
  return session;
}

function ready<T>(load: () => T): MaybePromise<T> {
  requireUser();
  if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
  if (readScenario() === "slow") return scenarioDelay().then(load);
  return load();
}

export const mockFeedbackService: FeedbackService = {
  listCategories() {
    return ready(() => readFeedbackCategories().filter((category) => category.active));
  },

  create(input: CreateFeedbackInput): MaybePromise<FeedbackItem> {
    return ready(() => {
      const session = requireUser();
      const category = readFeedbackCategories().find((item) => item.id === input.categoryId && item.active);
      const description = input.description.trim();
      if (!category || !description || description.length > 2000) throw new Error("feedback:invalid");
      const now = scenarioNow().toISOString();
      const item: FeedbackItem = {
        id: `feedback-${Date.now()}`, userId: session.userId!, userName: session.name || session.phone || session.userId!,
        userPhone: session.phone ?? "", categoryId: category.id, description, status: "new",
        createdAt: now, updatedAt: now,
      };
      writeFeedbackItem(item);
      // Internal notes never leave the customer service projection.
      const customerItem = { ...item };
      delete customerItem.internalNote;
      return customerItem;
    });
  },
};

import reviewsJson from "@/mocks/reviews.json";
import businessReviewsJson from "@/mocks/business-reviews.json";
import { readJson } from "@/mocks/store";
import { readScenario, scenarioDelay } from "@/mocks/scenario";
import type { BusinessReview, ProfileReview, Session } from "@/types/models";
import type { MaybePromise, ReviewService } from "../types";
import { guestSession } from "../session/defaults";

type StoredReview = ProfileReview & { customerId: string };
const reviews = reviewsJson as StoredReview[];
const businessReviews = businessReviewsJson as BusinessReview[];

function payload(): ProfileReview[] {
  const session = readJson<Session>("session", guestSession());
  if (!session.userId || readScenario() === "empty") return [];
  return reviews
    .filter((review) => review.customerId === session.userId)
    .map((review) => ({
      id: review.id,
      businessId: review.businessId,
      businessName: review.businessName,
      businessCoverUrl: review.businessCoverUrl,
      rating: review.rating,
      text: review.text,
      createdAt: review.createdAt,
      bookingId: review.bookingId,
      source: review.source,
    }));
}

export const mockReviewService: ReviewService = {
  listMine(): MaybePromise<ProfileReview[]> {
    if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
    if (readScenario() === "slow") return scenarioDelay().then(payload);
    return payload();
  },
  listForBusiness(businessId: string): MaybePromise<BusinessReview[]> {
    if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
    const load = () => readScenario() === "empty"
      ? []
      : businessReviews.filter((review) => review.businessId === businessId);
    if (readScenario() === "slow") return scenarioDelay().then(load);
    return load();
  },
};

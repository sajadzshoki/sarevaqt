import businessReviewsJson from "@/mocks/business-reviews.json";
import { findBusinessDetail } from "@/mocks/businessDirectory";
import { readBookings } from "@/mocks/bookingStore";
import { readBusinessMode } from "@/mocks/modeStore";
import { readBusinessCustomers, readReviewModeration, readStoredReviews, writeStoredReviews, type StoredReview } from "@/mocks/reviewStore";
import { readJson } from "@/mocks/store";
import { shiftSeedIso } from "@/mocks/bookingFixtures";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import { invalidateReviewCache } from "@/lib/reviewCache";
import { normalizePhone } from "@/lib/phone";
import type { BusinessReview, ProfileReview, Session } from "@/types/models";
import type { CreateReviewInput, ReviewService } from "../types";
import { guestSession } from "../session/defaults";

function publicReviews(): BusinessReview[] {
  return (businessReviewsJson as BusinessReview[]).map((review) => ({
    ...review,
    createdAt: shiftSeedIso(review.createdAt),
  }));
}

function currentSession(): Session {
  return readJson<Session>("session", guestSession());
}

function profilePayload(review: StoredReview): ProfileReview {
  const moderation = readReviewModeration()[review.id];
  return {
    id: review.id,
    businessId: review.businessId,
    businessName: review.businessName,
    businessCoverUrl: review.businessCoverUrl,
    rating: review.rating,
    text: review.text,
    createdAt: review.createdAt,
    bookingId: review.bookingId,
    source: review.source,
    ...(moderation?.hidden ? { hidden: true } : {}),
  };
}

function businessPayload(review: StoredReview): BusinessReview {
  const moderation = readReviewModeration()[review.id];
  return {
    id: review.id,
    businessId: review.businessId,
    customerId: review.customerId,
    customerName: review.customerName ?? review.customerId,
    customerAvatarUrl: review.customerAvatarUrl,
    bookingId: review.bookingId,
    source: review.source,
    rating: review.rating,
    text: review.text,
    createdAt: review.createdAt,
    ...(moderation?.hidden ? { hidden: true, hiddenReason: moderation.reason } : {}),
  };
}

function reviewKey(review: BusinessReview): string {
  return review.bookingId ? `booking:${review.bookingId}` : `text:${review.businessId}:${review.text}`;
}

function mine(): ProfileReview[] {
  const session = currentSession();
  if (!session.userId || readScenario() === "empty") return [];
  return readStoredReviews()
    .filter((review) => review.customerId === session.userId)
    .map(profilePayload);
}

function forBusiness(businessId: string): BusinessReview[] {
  if (readScenario() === "empty") return [];
  const moderation = readReviewModeration();
  const visible = publicReviews()
    .filter((review) => review.businessId === businessId && !moderation[review.id]?.hidden)
    .map((review) => ({ ...review, hidden: undefined }));
  const keys = new Set(visible.map(reviewKey));
  const stored = readStoredReviews()
    .filter((review) => review.businessId === businessId)
    .map(businessPayload)
    .filter((review) => !review.hidden && !keys.has(reviewKey(review)));
  return [...visible, ...stored];
}

async function ready(): Promise<void> {
  if (readScenario() === "error") throw new Error("scenario: error");
  await scenarioDelay();
}

export const mockReviewService: ReviewService = {
  async listMine(): Promise<ProfileReview[]> {
    await ready();
    return mine();
  },

  async listForBusiness(businessId: string): Promise<BusinessReview[]> {
    await ready();
    return forBusiness(businessId);
  },

  async create(input: CreateReviewInput): Promise<BusinessReview> {
    await ready();
    const session = currentSession();
    if (!session.userId) throw new Error("review:authentication_required");
    const detail = findBusinessDetail(input.businessId);
    if (!detail) throw new Error("review:not_found");
    const mode = readBusinessMode(detail.id, detail.mode ?? "booking");
    if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5 || !input.text.trim()) {
      throw new Error("review:invalid");
    }
    const source = input.source ?? (input.bookingId ? "booking" : "manual_customer");
    const stored = readStoredReviews();
    if (source === "booking") {
      const booking = readBookings().find((item) => item.id === input.bookingId);
      if (
mode === "showcase"
        || !booking
        || booking.businessId !== detail.id
        || booking.customerId !== session.userId
        || booking.status !== "completed"
      ) throw new Error("review:not_eligible");
      if (stored.some((review) => review.bookingId === booking.id)) throw new Error("review:already_exists");
    } else {
      const eligible = mode === "showcase" && readBusinessCustomers().some((customer) =>
        customer.businessId === detail.id
        && (customer.customerId === session.userId || (session.phone != null && normalizePhone(customer.phone) === normalizePhone(session.phone))),
      );
      if (!eligible) throw new Error("review:not_eligible");
    }
    const review: StoredReview = {
      id: `review-${Date.now()}`,
      customerId: session.userId,
      customerName: session.name ?? session.phone ?? session.userId,
      customerAvatarUrl: session.avatarUrl ?? undefined,
      businessId: detail.id,
      businessName: detail.name,
      businessCoverUrl: detail.gallery.coverUrl,
      rating: input.rating,
      text: input.text.trim(),
      createdAt: scenarioNow().toISOString(),
      bookingId: source === "booking" ? input.bookingId : undefined,
      source,
    };
    writeStoredReviews([...stored, review]);
    invalidateReviewCache();
    return businessPayload(review);
  },
};

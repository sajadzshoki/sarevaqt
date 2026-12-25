import type { BusinessReview, ProfileReview } from "@/types/models";
import type { CreateReviewInput, ReviewService } from "../types";

export const apiReviewService: ReviewService = {
  async listMine(): Promise<ProfileReview[]> {
    const response = await fetch("/api/reviews/mine");
    if (!response.ok) throw new Error(`reviews: ${response.status}`);
    return (await response.json()) as ProfileReview[];
  },
  async listForBusiness(businessId: string): Promise<BusinessReview[]> {
    const response = await fetch(`/api/businesses/${encodeURIComponent(businessId)}/reviews`);
    if (!response.ok) throw new Error(`reviews: ${response.status}`);
    return (await response.json()) as BusinessReview[];
  },
  async create(input: CreateReviewInput): Promise<BusinessReview> {
    const response = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) throw new Error(`reviews: ${response.status}`);
    return (await response.json()) as BusinessReview;
  },
};

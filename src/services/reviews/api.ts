import type { BusinessReview, ProfileReview } from "@/types/models";
import type { ReviewService } from "../types";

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
};

import type { BusinessReview, ProfileReview } from "@/types/models";
import type { CreateReviewInput, ReviewService } from "../types";
import { apiRequest } from "../http";

export const apiReviewService: ReviewService = {
  listMine(): Promise<ProfileReview[]> {
    return apiRequest("/reviews/mine");
  },
  listForBusiness(businessId: string): Promise<BusinessReview[]> {
    return apiRequest(`/businesses/${encodeURIComponent(businessId)}/reviews`);
  },
  create(input: CreateReviewInput): Promise<BusinessReview> {
    return apiRequest("/reviews", { method: "POST", body: input });
  },
};

import type { FeedbackCategory, FeedbackItem } from "@/types/models";
import type { CreateFeedbackInput, FeedbackService } from "../types";
import { apiRequest } from "../http";

export const apiFeedbackService: FeedbackService = {
  listCategories(): Promise<FeedbackCategory[]> {
    return apiRequest("/feedback/categories");
  },
  async create(input: CreateFeedbackInput): Promise<FeedbackItem> {
    const item = await apiRequest<FeedbackItem>("/feedback", { method: "POST", body: input });
    const customerItem = { ...item };
    delete customerItem.internalNote;
    return customerItem;
  },
};

import type { FeedbackCategory, FeedbackItem } from "@/types/models";
import type { CreateFeedbackInput, FeedbackService } from "../types";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!response.ok) throw new Error(`feedback: ${response.status}`);
  return (await response.json()) as T;
}

export const apiFeedbackService: FeedbackService = {
  listCategories(): Promise<FeedbackCategory[]> {
    return request<FeedbackCategory[]>("/feedback/categories");
  },
  async create(input: CreateFeedbackInput): Promise<FeedbackItem> {
    const item = await request<FeedbackItem>("/feedback", { method: "POST", body: JSON.stringify(input) });
    const customerItem = { ...item };
    delete customerItem.internalNote;
    return customerItem;
  },
};

import type { ContentPage, ContentSlug, SupportContent } from "@/types/models";
import type { ContentService } from "../types";
import { apiRequest } from "../http";

export const apiContentService: ContentService = {
  getPage(slug: ContentSlug): Promise<ContentPage | null> {
    return apiRequest(`/content/${encodeURIComponent(slug)}`, { nullOn404: true });
  },
  getSupport(): Promise<SupportContent> {
    return apiRequest("/support");
  },
};

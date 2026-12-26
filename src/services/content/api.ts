import type { ContentPage, ContentSlug, SupportContent } from "@/types/models";
import type { ContentService } from "../types";

export const apiContentService: ContentService = {
  async getPage(slug: ContentSlug): Promise<ContentPage | null> {
    const response = await fetch(`/api/content/${encodeURIComponent(slug)}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`content: ${response.status}`);
    return (await response.json()) as ContentPage;
  },
  async getSupport(): Promise<SupportContent> {
    const response = await fetch("/api/support");
    if (!response.ok) throw new Error(`support: ${response.status}`);
    return (await response.json()) as SupportContent;
  },
};

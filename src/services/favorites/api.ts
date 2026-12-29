import type { FavoritesService } from "../types";
import { apiRequest } from "../http";

export const apiFavoritesService: FavoritesService = {
  list(): Promise<string[]> {
    return apiRequest("/me/favorites");
  },

  toggle(businessId: string): Promise<string[]> {
    return apiRequest(`/me/favorites/${encodeURIComponent(businessId)}`, { method: "POST" });
  },
};

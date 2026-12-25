import type { FavoritesService } from "../types";

export const apiFavoritesService: FavoritesService = {
  async list(): Promise<string[]> {
    const response = await fetch("/api/me/favorites");
    if (!response.ok) throw new Error(`favorites: ${response.status}`);
    return (await response.json()) as string[];
  },

  async toggle(businessId: string): Promise<string[]> {
    const response = await fetch(`/api/me/favorites/${encodeURIComponent(businessId)}`, {
      method: "POST",
    });
    if (!response.ok) throw new Error(`favorites: ${response.status}`);
    return (await response.json()) as string[];
  },
};

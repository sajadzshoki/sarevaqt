import homeJson from "@/mocks/home.json";
import { readJson, writeJson } from "@/mocks/store";
import type { HomeData } from "@/types/models";
import type { FavoritesService, MaybePromise } from "../types";

const seeded = (homeJson as HomeData).nearbyBusinesses
  .filter((item) => item.isFavorite)
  .map((item) => item.id);

export const mockFavoritesService: FavoritesService = {
  list(): MaybePromise<string[]> {
    return readJson<string[]>("favorites", seeded);
  },

  toggle(businessId: string): MaybePromise<string[]> {
    const current = readJson<string[]>("favorites", seeded);
    const next = current.includes(businessId)
      ? current.filter((id) => id !== businessId)
      : [...current, businessId];
    writeJson("favorites", next);
    return next;
  },
};

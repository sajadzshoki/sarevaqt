import homeJson from "@/mocks/home.json";
import { readJson, writeJson } from "@/mocks/store";
import { guestSession } from "@/services/session/defaults";
import type { HomeData, Session } from "@/types/models";
import type { FavoritesService, MaybePromise } from "../types";

const seeded = (homeJson as HomeData).nearbyBusinesses
  .filter((item) => item.isFavorite)
  .map((item) => item.id);

function currentSession(): Session {
  return readJson<Session>("session", guestSession());
}

function storageKey(userId: string): string {
  return `favorites:${userId}`;
}

export const mockFavoritesService: FavoritesService = {
  list(): MaybePromise<string[]> {
    const session = currentSession();
    // Guests never inherit another account's persisted favourites.
    if (!session.userId) return [];
    return readJson<string[]>(storageKey(session.userId), seeded);
  },

  toggle(businessId: string): MaybePromise<string[]> {
    const session = currentSession();
    if (!session.userId) throw new Error("auth:login_required");
    const key = storageKey(session.userId);
    const current = readJson<string[]>(key, seeded);
    const next = current.includes(businessId)
      ? current.filter((id) => id !== businessId)
      : [...current, businessId];
    writeJson(key, next);
    return next;
  },
};

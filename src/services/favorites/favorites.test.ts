import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockFavoritesService } from "./mock";
import { guestSession } from "@/services/session/defaults";
import { readJson, writeJson } from "@/mocks/store";
import type { Session } from "@/types/models";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};

const customer: Session = {
  role: "customer",
  userId: "customer-ali",
  cityId: "tehran",
  neighborhoodId: null,
  citySelected: true,
  phone: "09120000001",
};
const otherCustomer: Session = { ...customer, userId: "customer-other", phone: "09120000009" };

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("favorites:customer-ali", ["aria-beauty"]);
});

afterEach(() => vi.unstubAllGlobals());

describe("favorites authentication and account boundaries", () => {
  it("does not read or write favorites as a guest", () => {
    writeJson("session", guestSession());
    expect(mockFavoritesService.list()).toEqual([]);
    expect(() => mockFavoritesService.toggle("sport-life")).toThrow("auth:login_required");
    expect(readJson<string[]>("favorites:customer-ali", [])).toEqual(["aria-beauty"]);
  });

  it("keeps signed-in writes but does not expose them after logout", () => {
    writeJson("session", customer);
    expect(mockFavoritesService.list()).toEqual(["aria-beauty"]);
    expect(mockFavoritesService.toggle("sport-life")).toEqual(["aria-beauty", "sport-life"]);
    writeJson("session", guestSession());
    expect(mockFavoritesService.list()).toEqual([]);
    expect(readJson<string[]>("favorites:customer-ali", [])).toEqual(["aria-beauty", "sport-life"]);
  });

  it("persists favorites under the signed-in account id", () => {
    writeJson("session", customer);
    mockFavoritesService.toggle("sport-life");
    writeJson("session", otherCustomer);
    expect(mockFavoritesService.list()).toEqual([]);
    expect(mockFavoritesService.toggle("aria-beauty")).toEqual(["aria-beauty"]);
    expect(readJson<string[]>("favorites:customer-ali", [])).toEqual(["aria-beauty", "sport-life"]);
    expect(readJson<string[]>("favorites:customer-other", [])).toEqual(["aria-beauty"]);
  });
});

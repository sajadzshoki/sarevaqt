import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockDiscoveryService } from "./mock";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("mock discovery filters", () => {
  it("applies category, mode, rating, reviews, status and amenity filters together", () => {
    const result = mockDiscoveryService.search({
      cityId: "tehran",
      neighborhoodId: "vanak",
      categoryId: "sport",
      mode: "showcase",
      minRating: 4.5,
      minReviews: 50,
      verified: true,
      open: true,
      amenities: ["wifi"],
    });
    expect(result.businesses.map((item) => item.id)).toEqual(["sport-life"]);
  });

  it("keeps legacy online-booking filtering and does not expose detail/contact fields", () => {
    const result = mockDiscoveryService.search({ cityId: "tehran", onlineBooking: true });
    expect(new Set(result.businesses.map((item) => item.id))).toEqual(new Set(["aria-beauty", "health-plus"]));
    for (const business of result.businesses) {
      expect(business).not.toHaveProperty("phone");
      expect(business).not.toHaveProperty("addressText");
      expect(business).not.toHaveProperty("mapPin");
      expect(business).not.toHaveProperty("detail");
      expect(business).not.toHaveProperty("lat");
      expect(business).not.toHaveProperty("lng");
    }
  });

  it("prefers an explicit mode over the legacy online-booking flag", () => {
    const result = mockDiscoveryService.search({
      cityId: "tehran",
      mode: "showcase",
      onlineBooking: true,
    });
    expect(new Set(result.businesses.map((item) => item.id))).toEqual(new Set(["sport-life", "auto-care"]));
  });

  it("provides disjoint 15-item pages from a customer cohort with 40+ businesses", () => {
    const first = mockDiscoveryService.search({ cityId: "tehran", offset: 0, limit: 15 });
    const second = mockDiscoveryService.search({ cityId: "tehran", offset: 15, limit: 15 });
    expect(first.businesses).toHaveLength(15);
    expect(second.businesses).toHaveLength(15);
    expect(first.total).toBeGreaterThanOrEqual(40);
    expect(first.hasMore).toBe(true);
    expect(second.hasMore).toBe(true);
    expect(new Set([...first.businesses, ...second.businesses].map((item) => item.id)).size).toBe(30);
    expect(first.offset).toBe(0);
    expect(second.offset).toBe(15);
  });

  it("sorts before projecting and leaves showcase location behavior unchanged", () => {
    const result = mockDiscoveryService.search({
      cityId: "tehran",
      sort: "distance",
      lat: 35.7101,
      lng: 51.4101,
    });
    expect(result.businesses[0]?.id).toBe("sport-life");
    expect(result.businesses.find((item) => item.id === "sport-life")?.lat).toBe(35.7101);
    expect(result.businesses.find((item) => item.id === "aria-beauty")).not.toHaveProperty("lat");
    expect(result.businesses.find((item) => item.id === "aria-beauty")).not.toHaveProperty("lng");
  });

  it("matches Persian search after Yeh/Kaf/ZWNJ/digit normalization", () => {
    const arabic = mockDiscoveryService.search({ cityId: "tehran", query: "سالن زيبايي" });
    const persian = mockDiscoveryService.search({ cityId: "tehran", query: "سالن زیبایی" });
    expect(arabic.businesses.map((item) => item.id)).toEqual(persian.businesses.map((item) => item.id));
    expect(persian.businesses.some((item) => item.id === "aria-beauty")).toBe(true);
  });

  it("caps omitted limits and does not return an unbounded list", () => {
    const result = mockDiscoveryService.search({ cityId: "tehran" });
    expect(result.businesses.length).toBeLessThanOrEqual(15);
    expect(result.limit).toBe(15);
  });
});

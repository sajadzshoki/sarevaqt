import { afterEach, describe, expect, it, vi } from "vitest";
import { apiDiscoveryService } from "./api";

const result = {
  categories: [],
  neighborhoods: [],
  businesses: [{
    id: "aria-beauty",
    name: "سالن زیبایی آریا",
    coverUrl: "/cover.jpg",
    rating: 4.9,
    distanceKm: 1.6,
    isFavorite: false,
    mode: "booking",
    neighborhoodId: "shariati",
    mapLat: 35.71234,
    mapLng: 51.41234,
    lat: 35.7001,
    lng: 51.4001,
    phone: "02188776655",
  }],
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("API discovery filter contract", () => {
  it("serializes every supported filter and the optional distance origin", async () => {
    const fetchMock = vi.fn(async (input: string) => {
      void input;
      return { ok: true, json: async () => result };
    });
    vi.stubGlobal("fetch", fetchMock);

    const searchResult = await apiDiscoveryService.search({
      cityId: "tehran",
      neighborhoodId: "vanak",
      query: "باشگاه",
      categoryId: "sport",
      mode: "showcase",
      onlineBooking: true,
      minRating: 4.5,
      minReviews: 50,
      verified: true,
      open: true,
      amenities: ["wifi", "parking"],
      sort: "distance",
      lat: 35.7,
      lng: 51.4,
    });

    const request = fetchMock.mock.calls[0]?.[0];
    if (request == null) throw new Error("fetch was not called");
    const url = new URL(request, "http://localhost");
    expect(url.pathname).toBe("/api/discovery");
    expect(searchResult.businesses[0]).not.toHaveProperty("lat");
    expect(searchResult.businesses[0]).not.toHaveProperty("lng");
    expect(searchResult.businesses[0]).not.toHaveProperty("phone");
    expect(searchResult.businesses[0]?.cityId).toBe("tehran");
    expect(searchResult.businesses[0]?.mapLat).toEqual(expect.any(Number));
    expect(searchResult.businesses[0]?.mapLng).toEqual(expect.any(Number));
    expect(searchResult.businesses[0]?.mapLat).not.toBe(35.7001);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      cityId: "tehran",
      neighborhoodId: "vanak",
      query: "باشگاه",
      categoryId: "sport",
      mode: "showcase",
      minRating: "4.5",
      minReviews: "50",
      verified: "true",
      open: "true",
      amenities: "wifi,parking",
      sort: "distance",
      lat: "35.7",
      lng: "51.4",
      offset: "0",
      limit: "15",
    });
  });

  it("serializes offset and limit for incremental result loading", async () => {
    const fetchMock = vi.fn(async (input: string) => {
      void input;
      return { ok: true, json: async () => result };
    });
    vi.stubGlobal("fetch", fetchMock);
    await apiDiscoveryService.search({ cityId: "tehran", offset: 15, limit: 15 });
    const request = fetchMock.mock.calls[0]?.[0];
    if (request == null) throw new Error("fetch was not called");
    const url = new URL(request, "http://localhost");
    expect(url.searchParams.get("offset")).toBe("15");
    expect(url.searchParams.get("limit")).toBe("15");
  });

  it("retains the legacy online-booking parameter without sending empty filters", async () => {
    const fetchMock = vi.fn(async (input: string) => {
      void input;
      return { ok: true, json: async () => result };
    });
    vi.stubGlobal("fetch", fetchMock);
    await apiDiscoveryService.search({ cityId: "tehran", onlineBooking: true });
    const request = fetchMock.mock.calls[0]?.[0];
    if (request == null) throw new Error("fetch was not called");
    const url = new URL(request, "http://localhost");
    expect(url.searchParams.get("onlineBooking")).toBe("true");
    expect(url.searchParams.get("offset")).toBe("0");
    expect(url.searchParams.get("limit")).toBe("15");
    expect(url.searchParams.has("query")).toBe(false);
    expect(url.searchParams.has("amenities")).toBe(false);
  });
});

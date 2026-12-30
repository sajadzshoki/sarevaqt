import { afterEach, describe, expect, it, vi } from "vitest";
import { apiHomeService } from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("API home payload contract", () => {
  it("sends the user origin and projects booking summaries after the response", async () => {
    const fetchMock = vi.fn(async (input: string) => {
      void input;
      return {
        ok: true,
        json: async () => ({
          nearbyBusinesses: [
            {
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
            },
            {
              id: "sport-life",
              name: "باشگاه اسپرت لایف",
              coverUrl: "/gym.jpg",
              rating: 4.7,
              distanceKm: 1.2,
              isFavorite: false,
              mode: "showcase",
              lat: 35.7101,
              lng: 51.4101,
            },
          ],
        }),
      };
    });
    vi.stubGlobal("fetch", fetchMock);

    const data = await apiHomeService.getHome("tehran", { lat: 35.7, lng: 51.4 });
    const request = fetchMock.mock.calls[0]?.[0];
    if (request == null) throw new Error("fetch was not called");
    const url = new URL(request, "http://localhost");
    expect(url.searchParams.get("cityId")).toBe("tehran");
    expect(url.searchParams.get("lat")).toBe("35.7");
    expect(url.searchParams.get("lng")).toBe("51.4");
    expect(data.nearbyBusinesses[0]).not.toHaveProperty("lat");
    expect(data.nearbyBusinesses[0]).not.toHaveProperty("lng");
    expect(data.nearbyBusinesses[0]).not.toHaveProperty("phone");
    expect(data.nearbyBusinesses[0]?.cityId).toBe("tehran");
    expect(data.nearbyBusinesses[0]?.mapLat).toEqual(expect.any(Number));
    expect(data.nearbyBusinesses[0]?.mapLng).toEqual(expect.any(Number));
    expect(data.nearbyBusinesses[0]?.mapLat).not.toBe(35.7001);
    expect(data.nearbyBusinesses[1]?.lat).toBe(35.7101);
  });
});

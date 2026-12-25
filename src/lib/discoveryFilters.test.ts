import { describe, expect, it } from "vitest";
import {
  clearDiscoveryFilterParams,
  discoveryFiltersToParams,
  parseDiscoveryFilters,
} from "@/lib/discoveryFilters";
import type { DiscoveryFilters } from "@/types/models";

describe("discovery filter URL contract", () => {
  it("accepts legacy online URLs and parses every current filter", () => {
    const legacy = parseDiscoveryFilters(new URLSearchParams("online=true"), "tehran");
    expect(legacy).toMatchObject({ mode: "booking", onlineBooking: true });

    const filters = parseDiscoveryFilters(new URLSearchParams(
      "neighborhood=vanak&category=sport&mode=showcase&minRating=4.5&minReviews=50&verified=true&open=true&amenities=wifi,parking,wifi,invalid&sort=distance&q=باشگاه",
    ), "tehran", 35.7, 51.4);
    expect(filters).toMatchObject({
      cityId: "tehran",
      neighborhoodId: "vanak",
      categoryId: "sport",
      mode: "showcase",
      onlineBooking: false,
      minRating: 4.5,
      minReviews: 50,
      verified: true,
      open: true,
      amenities: ["wifi", "parking"],
      sort: "distance",
      query: "باشگاه",
      lat: 35.7,
      lng: 51.4,
    });
  });

  it("round-trips a draft and preserves unrelated params and city scope", () => {
    const draft: DiscoveryFilters = {
      cityId: "shiraz",
      categoryId: "barber",
      mode: "booking",
      amenities: ["parking"],
      sort: "distance",
    };
    const params = discoveryFiltersToParams(draft, new URLSearchParams("cityId=tehran&keep=1&online=true"));
    expect(params.get("keep")).toBe("1");
    expect(params.get("cityId")).toBe("shiraz");
    expect(params.get("online")).toBeNull();
    expect(parseDiscoveryFilters(params, "shiraz")).toMatchObject(draft);
    const cleared = clearDiscoveryFilterParams(params, "shiraz");
    expect(cleared.get("cityId")).toBe("shiraz");
    expect(cleared.get("keep")).toBe("1");
    expect(cleared.get("category")).toBeNull();
    expect(cleared.get("mode")).toBeNull();
    expect(cleared.get("amenities")).toBeNull();
  });

  it("ignores malformed numeric and enum values", () => {
    const filters = parseDiscoveryFilters(new URLSearchParams("minRating=-2&minReviews=nope&mode=other&sort=other"), "tehran");
    expect(filters.minRating).toBeUndefined();
    expect(filters.minReviews).toBeUndefined();
    expect(filters.mode).toBeUndefined();
    expect(filters.sort).toBe("rating");
  });
});

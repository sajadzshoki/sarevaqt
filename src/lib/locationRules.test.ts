import { describe, expect, it } from "vitest";
import { neighborhoodRequired } from "./locationRules";

describe("neighborhood requirement", () => {
  it("is required only when the city has active neighborhoods", () => {
    const neighborhoods = [
      { cityId: "tehran", active: true },
      { cityId: "empty-city", active: false },
    ];
    expect(neighborhoodRequired("tehran", "", neighborhoods)).toBe(true);
    expect(neighborhoodRequired("tehran", "vanak", neighborhoods)).toBe(false);
    expect(neighborhoodRequired("empty-city", "", neighborhoods)).toBe(false);
    expect(neighborhoodRequired("no-hoods", "", neighborhoods)).toBe(false);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockHomeService } from "./mock";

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

describe("home business payload privacy", () => {
  it("uses the user origin for sorting before removing booking coordinates", async () => {
    const home = await mockHomeService.getHome("tehran", { lat: 35.7101, lng: 51.4101 });
    expect(home.nearbyBusinesses[0]?.id).toBe("sport-life");
    const booking = home.nearbyBusinesses.find((item) => item.id === "aria-beauty");
    expect(booking).not.toHaveProperty("lat");
    expect(booking).not.toHaveProperty("lng");
    expect(home.nearbyBusinesses.find((item) => item.id === "sport-life")?.lat).toBe(35.7101);
  });
});

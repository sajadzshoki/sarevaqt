import { describe, expect, it } from "vitest";
import { clampNavCenter, createNavPath, navItemsPadding } from "./BottomNav";

describe("BottomNav geometry", () => {
  it.each([3, 4, 5])("keeps %i equal columns clear of the 75px edge clamp", (count) => {
    const width = 328;
    const padding = navItemsPadding(width, count);
    const column = (width - padding * 2) / count;

    expect(column).toBeGreaterThanOrEqual(44);
    expect(padding + column / 2).toBeCloseTo(75, 5);
    expect(width - padding - column / 2).toBeCloseTo(width - 75, 5);
  });

  it("clamps both edges and keeps the notch cubic and finite", () => {
    expect(clampNavCenter(0, 328)).toBe(75);
    expect(clampNavCenter(328, 328)).toBe(253);
    expect(clampNavCenter(164, 328)).toBe(164);

    for (const center of [75, 164, 253]) {
      const path = createNavPath(328, center);
      expect(path).toContain("C");
      expect(path).toContain("34");
      expect(path).not.toMatch(/NaN|Infinity/);
      expect(path.trim().endsWith("Z")).toBe(true);
    }
  });
});

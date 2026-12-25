import { describe, expect, it } from "vitest";
import { dateInJalaliMonth, getJalaliMonthGrid, toJalali } from "@/lib/jalali";

describe("Jalali date selection", () => {
  const anchor = new Date("2025-12-10T00:00:00Z");

  it("selects a requested year, month and day", () => {
    const current = toJalali(anchor);
    const selected = dateInJalaliMonth(anchor, current.year + 1, current.month === 12 ? 1 : current.month + 1, 15);
    expect(toJalali(selected)).toEqual({
      year: current.year + 1,
      month: current.month === 12 ? 1 : current.month + 1,
      day: 15,
    });
  });

  it("clamps a day to the last day of a shorter month", () => {
    const current = toJalali(anchor);
    const selected = dateInJalaliMonth(anchor, current.year, 12, 31);
    const parts = toJalali(selected);
    const days = getJalaliMonthGrid(selected).days.filter((day) => day !== null);
    expect(parts.year).toBe(current.year);
    expect(parts.month).toBe(12);
    expect(parts.day).toBeLessThanOrEqual(days.length);
    expect(parts.day).toBeLessThan(31);
  });
});

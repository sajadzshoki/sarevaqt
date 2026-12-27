/**
 * Jalali calendar helpers for the UI kit. Dates used by the grid are UTC
 * date-only values; public formatting and selection use Tehran calendar days.
 */
const DAY_MS = 24 * 60 * 60 * 1000;

const jalaliParts = new Intl.DateTimeFormat("en-US-u-ca-persian", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "UTC",
});
const jalaliMonth = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const jalaliFullDate = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const jalaliWeekday = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  weekday: "long",
  timeZone: "UTC",
});
const jalaliMonthName = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  month: "long",
  timeZone: "UTC",
});
const tehranDayParts = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Asia/Tehran",
});

export interface JalaliDate {
  year: number;
  month: number;
  day: number;
}

export interface JalaliMonthGrid {
  year: number;
  month: number;
  start: Date;
  end: Date;
  /** Empty cells before the first day; Saturday is column zero. */
  leading: number;
  days: Array<Date | null>;
}

function numberPart(parts: Intl.DateTimeFormatPart[], type: string): number {
  return Number(parts.find((part) => part.type === type)?.value);
}

/** Normalize an instant to the calendar day it falls on in Asia/Tehran. */
export function tehranDay(date: Date): Date {
  const parts = tehranDayParts.formatToParts(date);
  return new Date(
    Date.UTC(
      numberPart(parts, "year"),
      numberPart(parts, "month") - 1,
      numberPart(parts, "day"),
    ),
  );
}

export function addDays(date: Date, amount: number): Date {
  return new Date(date.getTime() + amount * DAY_MS);
}

export function toJalali(date: Date): JalaliDate {
  const parts = jalaliParts.formatToParts(tehranDay(date));
  return {
    year: numberPart(parts, "year"),
    month: numberPart(parts, "month"),
    day: numberPart(parts, "day"),
  };
}

export function startOfJalaliMonth(date: Date): Date {
  const current = toJalali(date);
  let cursor = tehranDay(date);
  for (let index = 0; index < 31; index += 1) {
    const previous = addDays(cursor, -1);
    const jalali = toJalali(previous);
    if (jalali.year !== current.year || jalali.month !== current.month) break;
    cursor = previous;
  }
  return cursor;
}

export function endOfJalaliMonth(date: Date): Date {
  const current = toJalali(date);
  let cursor = tehranDay(date);
  for (let index = 0; index < 31; index += 1) {
    const next = addDays(cursor, 1);
    const jalali = toJalali(next);
    if (jalali.year !== current.year || jalali.month !== current.month) break;
    cursor = next;
  }
  return cursor;
}

/** Return the first day of the requested Jalali month, relative to `date`. */
export function shiftJalaliMonth(date: Date, amount: number): Date {
  let cursor = startOfJalaliMonth(date);
  const direction = amount < 0 ? -1 : 1;
  for (let index = 0; index < Math.abs(amount); index += 1) {
    if (direction > 0) {
      cursor = addDays(endOfJalaliMonth(cursor), 1);
    } else {
      cursor = startOfJalaliMonth(addDays(startOfJalaliMonth(cursor), -1));
    }
  }
  return cursor;
}

/** Build a Saturday-first grid with null padding cells at either edge. */
export function getJalaliMonthGrid(date: Date): JalaliMonthGrid {
  const start = startOfJalaliMonth(date);
  const end = endOfJalaliMonth(date);
  const jalali = toJalali(start);
  const daysInMonth = Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1;
  const leading = (start.getUTCDay() + 1) % 7;
  const cellCount = Math.ceil((leading + daysInMonth) / 7) * 7;
  const days: Array<Date | null> = Array.from({ length: cellCount }, (_, index) => {
    const dayIndex = index - leading;
    return dayIndex >= 0 && dayIndex < daysInMonth ? addDays(start, dayIndex) : null;
  });
  return { year: jalali.year, month: jalali.month, start, end, leading, days };
}

/** A date at noon in Tehran, avoiding a date-only value shifting on conversion. */
export function toTehranNoon(day: Date): Date {
  return new Date(`${day.toISOString().slice(0, 10)}T12:00:00+03:30`);
}

export function formatJalaliMonth(date: Date): string {
  return jalaliMonth.format(tehranDay(date));
}

export function formatJalaliFullDate(date: Date): string {
  return jalaliFullDate.format(tehranDay(date));
}

export function formatJalaliWeekday(date: Date): string {
  return jalaliWeekday.format(tehranDay(date));
}

export function formatJalaliMonthName(date: Date): string {
  return jalaliMonthName.format(tehranDay(date));
}

export function isSameDay(dateA: Date, dateB: Date): boolean {
  return tehranDay(dateA).getTime() === tehranDay(dateB).getTime();
}

/** Return a date in a requested Jalali year/month, clamping to the month's last day. */
export function dateInJalaliMonth(anchor: Date, year: number, month: number, day = 1): Date {
  const current = toJalali(anchor);
  const monthDelta = (year - current.year) * 12 + month - current.month;
  const first = shiftJalaliMonth(anchor, monthDelta);
  const days = getJalaliMonthGrid(first).days.filter((date): date is Date => date !== null);
  const safeDay = Math.max(1, Math.min(day, days.length));
  return days[safeDay - 1] ?? first;
}

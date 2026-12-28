/**
 * All number, money and date formatting. Persian digits, «٬» thousands, «٫» decimals,
 * Jalali calendar, Tehran time. Never format by hand in components.
 */
const LOCALE = "fa-IR";
const TIME_ZONE = "Asia/Tehran";
const PERCENT_SIGN = "\u066A";

const integerFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const decimalFormat = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const timeFormat = new Intl.DateTimeFormat(LOCALE, {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: TIME_ZONE,
});
const jalaliDayMonthFormat = new Intl.DateTimeFormat(`${LOCALE}-u-ca-persian`, {
  day: "numeric",
  month: "long",
  timeZone: TIME_ZONE,
});
const dayKeyFormat = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE });
const jalaliWeekdayFormat = new Intl.DateTimeFormat(`${LOCALE}-u-ca-persian`, {
  weekday: "short",
  timeZone: TIME_ZONE,
});

/** 1250000 → ۱٬۲۵۰٬۰۰۰ */
export function formatNumber(value: number): string {
  // Intl renders -0 as "−۰"; a zero amount must read plain "۰".
  return integerFormat.format(value === 0 ? 0 : value);
}

/** Convert digits in an identifier or OTP without adding thousands separators. */
export function formatDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)] ?? digit);
}

/** 4.9 → ۴٫۹ */
export function formatDecimal(value: number): string {
  return decimalFormat.format(value);
}

/** 12 → ۱۲٪ */
export function formatPercent(value: number): string {
  return `${integerFormat.format(value)}${PERCENT_SIGN}`;
}

/** ISO → ۱۰:۳۰ */
export function formatTime(iso: string): string {
  return timeFormat.format(new Date(iso));
}

/** Schedule-minute value → Persian 24-hour time, including ۲۴:۰۰ for midnight. */
export function formatMinuteTime(minute: number): string {
  const hours = formatNumber(Math.floor(minute / 60)).padStart(2, "۰");
  const minutes = formatNumber(minute % 60).padStart(2, "۰");
  return `${hours}:${minutes}`;
}

/** ISO → ۱۹ آذر */
export function formatJalaliDayMonth(iso: string): string {
  return jalaliDayMonthFormat.format(new Date(iso));
}

/** ISO → روز هفته به فارسی */
export function formatJalaliWeekday(iso: string): string {
  return jalaliWeekdayFormat.format(new Date(iso));
}

/** ISO → ۸ آذر ۱۴۰۴ */
export function formatJalaliDate(iso: string): string {
  return new Intl.DateTimeFormat(`${LOCALE}-u-ca-persian`, {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: TIME_ZONE,
  }).format(new Date(iso));
}

/** Same calendar day in Tehran. */
export function isSameDay(isoA: string, isoB: string): boolean {
  return dayKeyFormat.format(new Date(isoA)) === dayKeyFormat.format(new Date(isoB));
}

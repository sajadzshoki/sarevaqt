import type { Booking, BusinessSummary, Category } from "@/types/models";

const PREFIX = "sarvaght:";
const MAX_VIEWED = 12;

interface ViewedBusiness {
  id: string;
  at: number;
}

function storageKey(userId: string | null): string {
  return `${PREFIX}homeViewed:${userId ?? "guest"}`;
}

function readRecords(userId: string | null): ViewedBusiness[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey(userId)) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is ViewedBusiness =>
      typeof item === "object" && item !== null
      && typeof (item as ViewedBusiness).id === "string"
      && typeof (item as ViewedBusiness).at === "number");
  } catch {
    return [];
  }
}

/** Most recently viewed IDs for one account; no business/contact payload is stored. */
export function readRecentlyViewedBusinessIds(userId: string | null): string[] {
  return readRecords(userId)
    .sort((a, b) => b.at - a.at)
    .map((item) => item.id);
}

/** Record only the ID and timestamp; exact location/contact data never enters this store. */
export function recordBusinessView(businessId: string, userId: string | null): void {
  if (typeof localStorage === "undefined" || !businessId) return;
  const records = readRecords(userId).filter((item) => item.id !== businessId);
  records.unshift({ id: businessId, at: Date.now() });
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(records.slice(0, MAX_VIEWED)));
  } catch {
    // Storage can be unavailable in private mode; the rest of the app still works.
  }
}

/** Earliest upcoming confirmed/in-progress booking, or null when there is none. */
export function nextActiveBooking(bookings: readonly Booking[], now: Date): Booking | null {
  const upcoming = bookings
    .filter((booking) => (booking.status === "confirmed" || booking.status === "in_progress")
      && Date.parse(booking.startsAt) >= now.getTime())
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  return upcoming[0] ?? null;
}

/** Businesses the customer has actually used, newest appointment first (rebook row). */
export function rebookBusinessIds(bookings: readonly Booking[]): string[] {
  const seen = new Set<string>();
  return [...bookings]
    .filter((booking) => booking.status === "completed" || booking.status === "confirmed" || booking.status === "in_progress")
    .sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt))
    .map((booking) => booking.businessId)
    .filter((id) => {
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
}

/**
 * The two Home category rows: the categories the user mostly visits/books
 * (bookings weigh more than views); without history, the first two in admin order.
 */
export function topHomeCategoryIds(
  categories: readonly Category[],
  businesses: readonly BusinessSummary[],
  viewedIds: readonly string[],
  bookings: readonly Booking[],
): string[] {
  const ordered = categories.filter((category) => category.id !== "all");
  const categoryByBusiness = new Map(businesses.map((business) => [business.id, business.categoryId]));
  const scores = new Map<string, number>();
  const add = (businessId: string, weight: number) => {
    const categoryId = categoryByBusiness.get(businessId);
    if (categoryId) scores.set(categoryId, (scores.get(categoryId) ?? 0) + weight);
  };
  viewedIds.forEach((id) => add(id, 2));
  bookings.forEach((booking) => add(booking.businessId, 3));
  const ranked = ordered
    .map((category, index) => ({ category, index, score: scores.get(category.id) ?? 0 }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((entry) => entry.category.id);
  return ranked.slice(0, 2);
}

/** Unique business IDs from the customer's own bookings, newest appointment first. */
export function recentBookingBusinessIds(bookings: readonly Booking[]): string[] {
  const seen = new Set<string>();
  return [...bookings]
    .sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt))
    .map((booking) => booking.businessId)
    .filter((id) => {
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
}

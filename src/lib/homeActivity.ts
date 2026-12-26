import type { Booking } from "@/types/models";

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

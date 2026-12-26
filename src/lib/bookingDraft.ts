export interface BookingDraft {
  serviceIds: string[];
  /** Tehran calendar day (YYYY-MM-DD), not a device-local date. */
  date: string | null;
  staffId: string | null;
  slotId: string | null;
}

export function emptyBookingDraft(): BookingDraft {
  return { serviceIds: [], date: null, staffId: null, slotId: null };
}

function storageKey(businessId: string): string {
  return `booking-draft:${businessId}`;
}

function validDraft(value: unknown): BookingDraft | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<BookingDraft>;
  if (!Array.isArray(candidate.serviceIds) || !candidate.serviceIds.every((id) => typeof id === "string")) return null;
  return {
    serviceIds: [...new Set(candidate.serviceIds)],
    date: typeof candidate.date === "string" ? candidate.date : null,
    staffId: typeof candidate.staffId === "string" ? candidate.staffId : null,
    slotId: typeof candidate.slotId === "string" ? candidate.slotId : null,
  };
}

/** Drafts live in session storage so login navigation does not lose the customer's selections. */
export function readBookingDraft(businessId: string): BookingDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(storageKey(businessId));
    return raw ? validDraft(JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

export function writeBookingDraft(businessId: string, draft: BookingDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(storageKey(businessId), JSON.stringify(draft));
  } catch {
    // Storage can be unavailable in private browsing; the in-memory draft still works.
  }
}

export function clearBookingDraft(businessId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(storageKey(businessId));
  } catch {
    // Nothing else is required when storage is unavailable.
  }
}

export function bookingReturnTarget(businessId: string): string {
  return `/business/${encodeURIComponent(businessId)}?booking=1`;
}

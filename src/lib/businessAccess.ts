import type { BusinessDetail, ModeBooking, Session, Staff } from "@/types/models";

export type BookingActor = "customer" | "business" | "staff";

/** Only accepted/active staff can pass an authorization or booking boundary. */
export function isActiveStaffMember(member: Staff): boolean {
  return member.active && (member.status == null || member.status === "active");
}

export interface BusinessAccess {
  /** Platform admins and the business owner can manage the complete business. */
  owner: boolean;
  /** Staff records linked to the signed-in user; empty for non-staff sessions. */
  staff: Staff[];
  /** Whether this session may read the management payload at all. */
  allowed: boolean;
}

/**
 * Resolve authorization from the session and the business's own staff records.
 * A staff role never becomes an owner permission merely because a business id is present.
 */
export function businessAccess(detail: BusinessDetail, session: Session): BusinessAccess {
  const admin = session.role === "admin" && !!session.userId && session.adminAuthenticated === true;
  const owner = admin || (
    session.role === "business"
    && !!session.userId
    // businessId supports legacy onboarding fixtures; ownerId supports explicit ownership.
    && (session.businessId === detail.id || detail.ownerId === session.userId)
  );
  const staff = session.role === "staff" && session.userId && session.businessId === detail.id
    ? (detail.staff ?? []).filter((member) =>
      isActiveStaffMember(member)
      && member.businessId === detail.id
      && (member.userId === session.userId || member.id === session.userId))
    : [];
  return { owner, staff, allowed: owner || staff.length > 0 };
}

export function ownStaffIds(access: BusinessAccess): Set<string> {
  return new Set(access.staff.map((member) => member.id));
}

/** Merge seed and persisted bookings without allowing duplicate ids or other businesses. */
export function businessBookings(detail: BusinessDetail, stored: readonly ModeBooking[]): ModeBooking[] {
  const byId = new Map<string, ModeBooking>();
  for (const booking of [...(detail.bookings ?? []), ...stored]) {
    if (booking.businessId && booking.businessId !== detail.id) continue;
    byId.set(booking.id, booking);
  }
  return [...byId.values()];
}

/**
 * Project a management payload for the current session. Staff receive only their
 * own bookings and staff-specific schedule rules; business-wide rules remain
 * visible because they are the upper bound of their own schedule.
 */
export function scopeBusinessPayload(
  detail: BusinessDetail,
  session: Session,
  stored: readonly ModeBooking[] = [],
): BusinessDetail {
  const access = businessAccess(detail, session);
  if (!access.allowed) throw new Error("business:forbidden");
  const bookings = businessBookings(detail, stored);
  if (access.owner) {
    return { ...detail, bookings };
  }
  const ids = ownStaffIds(access);
  const staffDetail = { ...detail };
  // Commission and registration documents are not staff schedule data.
  delete staffDetail.commissionRate;
  delete staffDetail.commissionRateOverride;
  delete staffDetail.documents;
  delete staffDetail.categoryChange;
  return {
    ...staffDetail,
    bookings: bookings.filter((booking) => booking.staffId != null && ids.has(booking.staffId)),
    staff: access.staff,
    scheduleRules: (detail.scheduleRules ?? []).filter((rule) =>
      rule.staffId == null || ids.has(rule.staffId)),
  };
}

/** Staff may edit only a staff-specific rule belonging to one of their own records. */
export function canEditScheduleRule(detail: BusinessDetail, session: Session, rule: { staffId?: string }): boolean {
  const access = businessAccess(detail, session);
  if (access.owner) return true;
  return rule.staffId != null && ownStaffIds(access).has(rule.staffId);
}

export function canCreateSchedule(detail: BusinessDetail, session: Session, staffId?: string): boolean {
  const access = businessAccess(detail, session);
  if (access.owner) return true;
  return staffId != null && ownStaffIds(access).has(staffId);
}

/** Authorize a booking action using the session, never a client-supplied role claim. */
export function canActOnBooking(
  detail: BusinessDetail,
  session: Session,
  booking: ModeBooking & { customerId?: string },
  by: BookingActor,
): boolean {
  if (!session.userId || booking.businessId !== detail.id) return false;
  if (by === "customer") {
    return session.role === "customer" && booking.customerId === session.userId;
  }
  const access = businessAccess(detail, session);
  if (by === "business") return access.owner;
  return session.role === "staff"
    && booking.staffId != null
    && access.staff.some((member) => member.id === booking.staffId);
}

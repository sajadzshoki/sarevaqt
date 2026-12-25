import { businessAccess, businessBookings } from "@/lib/businessAccess";
import type { BusinessDetail, BusinessSummary, ModeBooking, Session } from "@/types/models";

export type BusinessContactVisibility = "full" | "public";

/**
 * Contact visibility is a data-layer decision, not a CSS condition. Showcase
 * keeps its established public contact behavior; booking mode is fail-closed.
 */
export function canViewBusinessContact(
  detail: BusinessDetail,
  session: Session,
  bookings: readonly ModeBooking[],
): boolean {
  if ((detail.mode ?? "booking") === "showcase") return true;

  const access = businessAccess(detail, session);
  // Contact visibility for an admin does not relax the separate management
  // authentication guard; an authenticated admin session is still required to
  // enter admin workflows. The role itself is privileged for this public read.
  const admin = session.role === "admin" && Boolean(session.userId);
  if (access.allowed || admin) return true;

  if (session.role !== "customer" || !session.userId) return false;
  return businessBookings(detail, bookings).some((booking) =>
    booking.businessId === detail.id
    && booking.customerId === session.userId
    && (booking.status === "confirmed" || booking.status === "completed"));
}

/**
 * Project a list summary without exposing booking-mode location/contact data.
 * Distance is calculated by the service before this projection; full contact
 * details remain available only through the authorized business-detail path.
 * Showcase keeps its established public payload unchanged.
 */
export function projectBusinessSummaryPrivacy(summary: BusinessSummary): BusinessSummary {
  if ((summary.mode ?? "booking") === "showcase") return { ...summary };
  return {
    id: summary.id,
    name: summary.name,
    coverUrl: summary.coverUrl,
    rating: summary.rating,
    ...(summary.reviewCount == null ? {} : { reviewCount: summary.reviewCount }),
    distanceKm: summary.distanceKm,
    isFavorite: summary.isFavorite,
    ...(summary.categoryId == null ? {} : { categoryId: summary.categoryId }),
    ...(summary.neighborhoodId == null ? {} : { neighborhoodId: summary.neighborhoodId }),
    ...(summary.mode == null ? {} : { mode: summary.mode }),
    ...(summary.isVerified == null ? {} : { isVerified: summary.isVerified }),
    ...(summary.isOpen == null ? {} : { isOpen: summary.isOpen }),
    ...(summary.amenities == null ? {} : { amenities: summary.amenities }),
    ...(summary.hasDetail == null ? {} : { hasDetail: summary.hasDetail }),
  };
}

/** Project a public business payload without mutating the source fixture. */
export function projectBusinessPrivacy(
  detail: BusinessDetail,
  session: Session,
  bookings: readonly ModeBooking[],
): BusinessDetail {
  if (canViewBusinessContact(detail, session, bookings)) {
    return { ...detail, contactVisibility: "full" };
  }
  const projected: BusinessDetail = { ...detail, contactVisibility: "public" };
  delete projected.phone;
  delete projected.addressText;
  delete projected.mapPin;
  delete projected.lat;
  delete projected.lng;
  // `address` is the public city/neighborhood label in the business contract;
  // exact street data lives only in addressText and is removed above.
  return projected;
}

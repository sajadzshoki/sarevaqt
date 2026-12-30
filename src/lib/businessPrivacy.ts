import { businessAccess, businessBookings } from "@/lib/businessAccess";
import type { BusinessDetail, BusinessSummary, ModeBooking, Session } from "@/types/models";

export type BusinessContactVisibility = "full" | "public";

const approximateCityCenters: Record<string, { lat: number; lng: number }> = {
  tehran: { lat: 35.7, lng: 51.4 },
  shiraz: { lat: 29.6, lng: 52.54 },
  isfahan: { lat: 32.65, lng: 51.67 },
};

function locationHash(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * A stable, deliberately coarse position for a public map. It is based only on
 * city and neighborhood, never on the business's exact coordinates or pin.
 */
export function withPublicMapPoint<T extends Pick<BusinessSummary, "cityId" | "neighborhoodId">>(
  summary: T,
): T & Pick<BusinessSummary, "mapLat" | "mapLng"> {
  return { ...summary, ...(approximateBusinessPosition(summary) ?? {}) };
}

export function approximateBusinessPosition(
  summary: Pick<BusinessSummary, "cityId" | "neighborhoodId">,
): Pick<BusinessSummary, "mapLat" | "mapLng"> | null {
  const center = summary.cityId ? approximateCityCenters[summary.cityId] : undefined;
  if (!center) return null;
  const hash = locationHash(
    summary.neighborhoodId ? `${summary.cityId}:${summary.neighborhoodId}` : (summary.cityId ?? ""),
  );
  const latOffset = ((hash % 2001) - 1000) / 10000;
  const lngOffset = (((hash >>> 11) % 2001) - 1000) / 10000;
  return {
    mapLat: Number((center.lat + latOffset).toFixed(5)),
    mapLng: Number((center.lng + lngOffset).toFixed(5)),
  };
}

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
  const approximate = approximateBusinessPosition(summary);
  if ((summary.mode ?? "booking") === "showcase") {
    return { ...summary, ...(approximate ?? {}) };
  }
  return {
    id: summary.id,
    name: summary.name,
    coverUrl: summary.coverUrl,
    ...(summary.logoUrl ? { logoUrl: summary.logoUrl } : {}),
    rating: summary.rating,
    ...(summary.reviewCount == null ? {} : { reviewCount: summary.reviewCount }),
    distanceKm: summary.distanceKm,
    isFavorite: summary.isFavorite,
    ...(summary.categoryId == null ? {} : { categoryId: summary.categoryId }),
    ...(summary.neighborhoodId == null ? {} : { neighborhoodId: summary.neighborhoodId }),
    ...(summary.cityId == null ? {} : { cityId: summary.cityId }),
    ...(approximate ?? {}),
    ...(summary.mode == null ? {} : { mode: summary.mode }),
    ...(summary.isVerified == null ? {} : { isVerified: summary.isVerified }),
    ...(summary.isOpen == null ? {} : { isOpen: summary.isOpen }),
    ...(summary.serviceNames == null ? {} : { serviceNames: summary.serviceNames }),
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
  const access = businessAccess(detail, session);
  const admin = session.role === "admin" && Boolean(session.userId);
  const privileged = access.allowed || admin;
  const mayViewDocuments = access.owner;
  const stripInternal = (payload: BusinessDetail): BusinessDetail => {
    if (privileged) return payload;
    const next = { ...payload };
    delete next.ownerId;
    delete next.status;
    delete next.referralCode;
    return next;
  };
  if (canViewBusinessContact(detail, session, bookings)) {
    const full: BusinessDetail = { ...detail, contactVisibility: "full" };
    if (!mayViewDocuments) delete full.documents;
    return stripInternal(full);
  }
  const projected: BusinessDetail = { ...detail, contactVisibility: "public" };
  delete projected.phone;
  delete projected.addressText;
  delete projected.mapPin;
  delete projected.lat;
  delete projected.lng;
  delete projected.documents;
  // `address` is the public city/neighborhood label in the business contract;
  // exact street data lives only in addressText and is removed above.
  return stripInternal(projected);
}

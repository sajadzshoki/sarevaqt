import type { SessionView } from "../session-view.js";

export type BusinessContactVisibility = "full" | "public";

export interface ApproximateCenterSource {
  cityId: string;
  neighborhoodId: string | null;
  cityLat?: number | null;
  cityLng?: number | null;
  neighborhoodLat?: number | null;
  neighborhoodLng?: number | null;
}

export interface SummarySource extends ApproximateCenterSource {
  id: string;
  name: string;
  coverUrl: string;
  logoUrl?: string | null;
  rating: number;
  reviewCount: number;
  distanceKm: number;
  categoryId: string;
  mode: "booking" | "showcase";
  isVerified: boolean;
  isOpen: boolean;
  serviceNames: string[];
  amenities: string[];
  lat?: number | null;
  lng?: number | null;
  hasDetail: boolean;
}

export interface PublicSummary {
  id: string;
  name: string;
  coverUrl: string;
  logoUrl?: string;
  rating: number;
  reviewCount: number;
  distanceKm: number;
  isFavorite: boolean;
  categoryId: string;
  neighborhoodId?: string;
  cityId: string;
  mapLat?: number;
  mapLng?: number;
  mode: "booking" | "showcase";
  isVerified: boolean;
  isOpen: boolean;
  serviceNames: string[];
  amenities: string[];
  lat?: number;
  lng?: number;
  hasDetail: boolean;
}

export interface DetailSource {
  id: string;
  ownerId: string;
  name: string;
  logoUrl?: string | null;
  category: string;
  isVerified: boolean;
  rating: number;
  reviewCount: number;
  address: string;
  distanceKm: number;
  isOpen: boolean;
  gallery: { coverUrl: string; count: number; images: string[] };
  about: string;
  serviceCount: number;
  services: Array<Record<string, unknown>>;
  amenities: string[];
  mode: "booking" | "showcase";
  provinceId: string;
  cityId: string;
  neighborhoodId: string | null;
  status: "pending" | "approved" | "rejected" | "suspended";
  bookingHorizonDays: number;
  phone: string;
  addressText: string;
  mapPin: string;
  lat?: number | null;
  lng?: number | null;
  referralCode: string;
  publicAddress: string;
}

export function publicAddressLabel(cityName: string, neighborhoodName?: string | null): string {
  const city = cityName.trim();
  const neighborhood = neighborhoodName?.trim();
  return neighborhood ? `${city}، ${neighborhood}` : city;
}

function locationHash(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function publicDistanceCoordinates(row: {
  mode: "booking" | "showcase";
  lat?: number | null;
  lng?: number | null;
} & ApproximateCenterSource): { lat: number; lng: number } | null {
  if (row.mode === "showcase" && row.lat != null && row.lng != null) {
    return { lat: row.lat, lng: row.lng };
  }
  const approximate = approximateBusinessPosition(row);
  return approximate ? { lat: approximate.mapLat, lng: approximate.mapLng } : null;
}

function finiteCoord(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function approximateBusinessPosition(
  summary: ApproximateCenterSource,
): { mapLat: number; mapLng: number } | null {
  const neighborhoodCenter = finiteCoord(summary.neighborhoodLat) && finiteCoord(summary.neighborhoodLng)
    ? { lat: summary.neighborhoodLat, lng: summary.neighborhoodLng }
    : null;
  const cityCenter = finiteCoord(summary.cityLat) && finiteCoord(summary.cityLng)
    ? { lat: summary.cityLat, lng: summary.cityLng }
    : null;
  const center = neighborhoodCenter ?? cityCenter;
  if (!center || !summary.cityId) return null;
  const hash = locationHash(
    summary.neighborhoodId ? `${summary.cityId}:${summary.neighborhoodId}` : summary.cityId,
  );
  const latOffset = ((hash % 2001) - 1000) / 10000;
  const lngOffset = (((hash >>> 11) % 2001) - 1000) / 10000;
  return {
    mapLat: Number((center.lat + latOffset).toFixed(5)),
    mapLng: Number((center.lng + lngOffset).toFixed(5)),
  };
}

export function projectBusinessSummaryPrivacy(summary: SummarySource): PublicSummary {
  const approximate = approximateBusinessPosition(summary);
  const base: PublicSummary = {
    id: summary.id,
    name: summary.name,
    coverUrl: summary.coverUrl,
    ...(summary.logoUrl ? { logoUrl: summary.logoUrl } : {}),
    rating: summary.rating,
    reviewCount: summary.reviewCount,
    distanceKm: summary.distanceKm,
    isFavorite: false,
    categoryId: summary.categoryId,
    ...(summary.neighborhoodId ? { neighborhoodId: summary.neighborhoodId } : {}),
    cityId: summary.cityId,
    ...(approximate ?? {}),
    mode: summary.mode,
    isVerified: summary.isVerified,
    isOpen: summary.isOpen,
    serviceNames: summary.serviceNames,
    amenities: summary.amenities,
    hasDetail: summary.hasDetail,
  };
  if (summary.mode === "showcase") {
    return {
      ...base,
      ...(typeof summary.lat === "number" ? { lat: summary.lat } : {}),
      ...(typeof summary.lng === "number" ? { lng: summary.lng } : {}),
    };
  }
  return base;
}

export function isPrivilegedBusinessViewer(detail: DetailSource, session: SessionView): boolean {
  const admin = session.role === "admin"
    && Boolean(session.userId)
    && session.adminAuthenticated === true;
  const owner = session.role === "business"
    && Boolean(session.userId)
    && (session.businessId === detail.id || detail.ownerId === session.userId);
  const staff = session.role === "staff"
    && Boolean(session.userId)
    && session.businessId === detail.id;
  return admin || owner || staff;
}

export function canViewBusinessContact(detail: DetailSource, session: SessionView): boolean {
  if (detail.mode === "showcase") return true;
  if (isPrivilegedBusinessViewer(detail, session)) return true;
  // Confirmed/completed bookings land in B4; until then booking-mode contact stays hidden.
  return false;
}

export function projectBusinessDetail(
  detail: DetailSource,
  session: SessionView,
): Record<string, unknown> {
  const full = canViewBusinessContact(detail, session);
  const payload: Record<string, unknown> = {
    id: detail.id,
    name: detail.name,
    ...(detail.logoUrl ? { logoUrl: detail.logoUrl } : {}),
    category: detail.category,
    isVerified: detail.isVerified,
    rating: detail.rating,
    reviewCount: detail.reviewCount,
    address: detail.mode === "booking" ? detail.publicAddress : detail.address,
    distanceKm: detail.distanceKm,
    isOpen: detail.isOpen,
    gallery: detail.gallery,
    contactVisibility: full ? "full" : "public",
    about: detail.about,
    serviceCount: detail.serviceCount,
    services: detail.services,
    amenities: detail.amenities,
    mode: detail.mode,
    provinceId: detail.provinceId,
    cityId: detail.cityId,
    ...(detail.neighborhoodId ? { neighborhoodId: detail.neighborhoodId } : {}),
    bookingHorizonDays: detail.bookingHorizonDays,
    serverTime: new Date().toISOString(),
  };
  if (isPrivilegedBusinessViewer(detail, session)) {
    payload.ownerId = detail.ownerId;
    payload.status = detail.status;
    payload.referralCode = detail.referralCode;
  }
  if (full) {
    if (detail.phone) payload.phone = detail.phone;
    if (detail.addressText) payload.addressText = detail.addressText;
    if (detail.mapPin) payload.mapPin = detail.mapPin;
    if (typeof detail.lat === "number") payload.lat = detail.lat;
    if (typeof detail.lng === "number") payload.lng = detail.lng;
  }
  return payload;
}

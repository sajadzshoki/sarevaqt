import { describe, expect, it } from "vitest";
import { approximateBusinessPosition, canViewBusinessContact, projectBusinessPrivacy, projectBusinessSummaryPrivacy } from "@/lib/businessPrivacy";
import type { BusinessDetail, BusinessSummary, BookingStatus, ModeBooking, Session } from "@/types/models";

const detail: BusinessDetail = {
  id: "business-1",
  ownerId: "owner-1",
  name: "Business",
  category: "Category",
  isVerified: true,
  rating: 5,
  reviewCount: 1,
  address: "Tehran, Central",
  addressText: "Exact street address",
  distanceKm: 1,
  isOpen: true,
  phone: "02100000000",
  mapPin: "Exact map pin",
  lat: 35.7,
  lng: 51.4,
  gallery: { coverUrl: "/cover.jpg", count: 1 },
  about: "About",
  serviceCount: 0,
  services: [],
  amenities: [],
  mode: "booking",
  staff: [{ id: "staff-1", businessId: "business-1", userId: "staff-user", name: "Staff", active: true }],
};

function session(patch: Partial<Session> = {}): Session {
  return { role: "customer", userId: "customer-1", cityId: "tehran", neighborhoodId: null, ...patch };
}

function booking(status: BookingStatus, patch: Partial<ModeBooking> = {}): ModeBooking {
  return {
    id: `booking-${status}`,
    businessId: "business-1",
    customerId: "customer-1",
    startsAt: "2025-12-10T10:00:00+03:30",
    endsAt: "2025-12-10T11:00:00+03:30",
    status,
    source: "online",
    ...patch,
  };
}

describe("business contact privacy", () => {
  it.each(["confirmed", "completed"] as const)("allows a customer with a %s booking", (status) => {
    const bookings = [booking(status)];
    expect(canViewBusinessContact(detail, session(), bookings)).toBe(true);
    expect(projectBusinessPrivacy(detail, session(), bookings).phone).toBe(detail.phone);
  });

  it.each(["checkout", "in_progress", "cancelled", "no_show"] as const)("does not allow a %s booking", (status) => {
    const bookings = [booking(status)];
    const projected = projectBusinessPrivacy(detail, session(), bookings);
    expect(projected.contactVisibility).toBe("public");
    expect(projected).not.toHaveProperty("phone");
    expect(projected).not.toHaveProperty("addressText");
    expect(projected).not.toHaveProperty("mapPin");
    expect(projected).not.toHaveProperty("lat");
    expect(projected).not.toHaveProperty("lng");
    expect(projected.address).toBe("Tehran, Central");
  });

  it("requires the booking to belong to the same customer and business", () => {
    expect(canViewBusinessContact(detail, session(), [booking("confirmed", { customerId: "other" })])).toBe(false);
    expect(canViewBusinessContact(detail, session(), [booking("confirmed", { businessId: "other" })])).toBe(false);
  });

  it("keeps showcase contact behavior unchanged", () => {
    const showcase = { ...detail, mode: "showcase" as const };
    const projected = projectBusinessPrivacy(showcase, session({ role: "guest", userId: null }), []);
    expect(projected.contactVisibility).toBe("full");
    expect(projected.phone).toBe(showcase.phone);
    expect(projected.addressText).toBe(showcase.addressText);
    expect(projected).not.toHaveProperty("ownerId");
    expect(projected).not.toHaveProperty("status");
    expect(projected).not.toHaveProperty("referralCode");
  });

  it("keeps ownerId, status and referralCode for the owner", () => {
    const owned = { ...detail, status: "approved" as const, referralCode: "ABCDE" };
    const projected = projectBusinessPrivacy(owned, session({ role: "business", userId: "owner-1" }), []);
    expect(projected.ownerId).toBe("owner-1");
    expect(projected.status).toBe("approved");
    expect(projected.referralCode).toBe("ABCDE");
  });

  it("retains full visibility for owner, staff and dual-factor admin", () => {
    expect(canViewBusinessContact(detail, session({ role: "business", userId: "owner-1" }), [])).toBe(true);
    expect(canViewBusinessContact(detail, session({ role: "staff", userId: "staff-user", businessId: "business-1" }), [])).toBe(true);
    expect(canViewBusinessContact(detail, session({ role: "admin", userId: "admin-1", adminAuthenticated: true }), [])).toBe(true);
  });

  it("gives an OTP-only admin the same public booking projection as an anonymous viewer", () => {
    const anonymous = projectBusinessPrivacy(detail, session({ role: "guest", userId: null }), []);
    const otpAdmin = projectBusinessPrivacy(detail, session({ role: "admin", userId: "admin-1", adminAuthenticated: false }), []);
    expect(canViewBusinessContact(detail, session({ role: "admin", userId: "admin-1" }), [])).toBe(false);
    expect(otpAdmin.contactVisibility).toBe("public");
    expect(otpAdmin).not.toHaveProperty("phone");
    expect(otpAdmin).not.toHaveProperty("addressText");
    expect(otpAdmin).not.toHaveProperty("mapPin");
    expect(otpAdmin).not.toHaveProperty("lat");
    expect(otpAdmin).not.toHaveProperty("lng");
    expect(otpAdmin).not.toHaveProperty("ownerId");
    expect(otpAdmin).not.toHaveProperty("status");
    expect(otpAdmin).not.toHaveProperty("referralCode");
    expect(otpAdmin.address).toBe(anonymous.address);
    expect(otpAdmin.contactVisibility).toBe(anonymous.contactVisibility);
  });

  it("keeps full booking-mode contact for a dual-factor admin", () => {
    const projected = projectBusinessPrivacy(
      { ...detail, status: "approved", referralCode: "ABCDE" },
      session({ role: "admin", userId: "admin-1", adminAuthenticated: true }),
      [],
    );
    expect(projected.contactVisibility).toBe("full");
    expect(projected.phone).toBe(detail.phone);
    expect(projected.addressText).toBe(detail.addressText);
    expect(projected.mapPin).toBe(detail.mapPin);
    expect(projected.lat).toBe(detail.lat);
    expect(projected.lng).toBe(detail.lng);
    expect(projected.ownerId).toBe("owner-1");
    expect(projected.status).toBe("approved");
    expect(projected.referralCode).toBe("ABCDE");
  });

  it("does not mutate the source detail", () => {
    projectBusinessPrivacy(detail, session({ role: "guest", userId: null }), []);
    expect(detail.phone).toBe("02100000000");
    expect(detail.addressText).toBe("Exact street address");
  });

  it("adds only deterministic neighborhood-level map coordinates to public booking summaries", () => {
    const summary: BusinessSummary = {
      id: detail.id,
      name: detail.name,
      coverUrl: detail.gallery.coverUrl,
      rating: detail.rating,
      reviewCount: detail.reviewCount,
      distanceKm: detail.distanceKm,
      isFavorite: false,
      cityId: "tehran",
      neighborhoodId: "central",
      cityLat: 35.7,
      cityLng: 51.4,
      mode: "booking",
      lat: detail.lat,
      lng: detail.lng,
    };
    const projected = projectBusinessSummaryPrivacy(summary);
    expect(projected).not.toHaveProperty("lat");
    expect(projected).not.toHaveProperty("lng");
    expect(projected.mapLat).toEqual(expect.any(Number));
    expect(projected.mapLng).toEqual(expect.any(Number));
    expect(projected.mapLat).not.toBe(detail.lat);
    expect(projected.mapLng).not.toBe(detail.lng);
    expect(projectBusinessSummaryPrivacy(summary)).toEqual(projected);
  });

  it("omits the public map point when the city has no coordinates", () => {
    expect(approximateBusinessPosition({ cityId: "nocoord", neighborhoodId: "central" })).toBeNull();
  });

  it("projects booking summaries to public fields while preserving showcase summaries", () => {
    const summary: BusinessSummary & { phone?: string; addressText?: string } = {
      id: "business-1",
      name: "Business",
      coverUrl: "/cover.jpg",
      rating: 5,
      reviewCount: 1,
      distanceKm: 1,
      isFavorite: false,
      neighborhoodId: "central",
      mode: "booking",
      lat: 35.7,
      lng: 51.4,
      phone: "02100000000",
      addressText: "Exact street address",
    };
    const projected = projectBusinessSummaryPrivacy(summary);
    expect(projected).not.toHaveProperty("lat");
    expect(projected).not.toHaveProperty("lng");
    expect(projected).not.toHaveProperty("phone");
    expect(projected).not.toHaveProperty("addressText");
    expect(projected.neighborhoodId).toBe("central");
    expect(summary.lat).toBe(35.7);

    const showcase = projectBusinessSummaryPrivacy({ ...summary, mode: "showcase" });
    expect(showcase).toMatchObject({ lat: 35.7, phone: "02100000000" });
  });
});

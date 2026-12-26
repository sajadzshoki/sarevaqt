import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  listNotifications,
  markAllNotificationsRead,
  publishBookingNotification,
  setNotificationRead,
} from "@/lib/notifications";
import { readBookings, writeBookings } from "@/mocks/bookingStore";
import type { Booking, BusinessDetail } from "@/types/models";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};

const business: BusinessDetail = {
  id: "business-1",
  ownerId: "owner-1",
  name: "Business",
  category: "Category",
  isVerified: true,
  rating: 5,
  reviewCount: 1,
  address: "City, Neighborhood",
  distanceKm: 1,
  isOpen: true,
  gallery: { coverUrl: "/cover.jpg", count: 1 },
  about: "About",
  serviceCount: 0,
  services: [],
  amenities: [],
  staff: [{ id: "staff-1", businessId: "business-1", userId: "staff-user", name: "Staff", active: true }],
};
const booking = {
  id: "booking-1",
  businessId: "business-1",
  customerId: "customer-1",
  staffId: "staff-1",
  businessName: "Business",
  status: "confirmed",
} as unknown as Booking;

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("event-driven notifications", () => {
  it("resolves customer, owner and only the assigned staff recipient", () => {
    publishBookingNotification("booking.created", { booking, business });
    expect(listNotifications("customer-1")).toHaveLength(1);
    expect(listNotifications("owner-1")).toHaveLength(1);
    expect(listNotifications("staff-user")).toHaveLength(1);
    expect(listNotifications("other-staff")).toHaveLength(0);
    expect(listNotifications(null)).toHaveLength(0);
  });

  it("emits from the mock booking store when a booking is created", () => {
    const existing = readBookings();
    const first = existing[0];
    if (!first) throw new Error("seed booking missing");
    writeBookings([...existing, { ...first, id: "booking-new", status: "confirmed" }]);
    expect(listNotifications("customer-ali").some((item) => item.bookingId === "booking-new" && item.kind === "booking.created")).toBe(true);
  });

  it("supports read, unread and mark-all-read without crossing accounts", () => {
    publishBookingNotification("booking.status_changed", { booking, business, previousStatus: "checkout" });
    const item = listNotifications("customer-1")[0];
    if (!item) throw new Error("notification was not created");
    setNotificationRead(item.id, "customer-1", true);
    expect(listNotifications("customer-1")[0]?.read).toBe(true);
    setNotificationRead(item.id, "customer-1", false);
    expect(listNotifications("customer-1")[0]?.read).toBe(false);
    markAllNotificationsRead("customer-1");
    expect(listNotifications("customer-1")[0]?.read).toBe(true);
    expect(listNotifications("owner-1")[0]?.read).toBe(false);
  });
});

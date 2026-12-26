import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockBookingService } from "./mock";
import { readBookings, readPayments, writeBookings } from "@/mocks/bookingStore";
import { writeJson } from "@/mocks/store";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};

const customer = (userId: string) => ({ role: "customer", userId, cityId: "tehran", neighborhoodId: null });
const startsAt = "2025-12-13T10:00:00+03:30";
const input = { businessId: "aria-beauty", serviceIds: ["svc-haircut"], startsAt };

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("now", "2025-12-10T09:41:00+03:30");
  writeJson("ledger", []);
  writeBookings([]);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("group A booking competition and payment rechecks", () => {
  it("serializes simultaneous creation attempts so only one can take the slot", async () => {
    writeJson("session", customer("customer-ali"));
    const results = await Promise.allSettled([
      mockBookingService.create({ ...input, staffId: "staff-ali" }),
      mockBookingService.create({ ...input, staffId: "staff-ali" }),
    ]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
    expect(readBookings()).toHaveLength(1);
  });

  it("rejects a second customer competing for the same staff time", async () => {
    writeJson("session", customer("customer-ali"));
    const first = await mockBookingService.create({ ...input, staffId: "staff-ali" });
    expect(first).toMatchObject({ staffId: "staff-ali", status: "checkout" });
    writeJson("session", customer("customer-other"));
    await expect(mockBookingService.create({ ...input, staffId: "staff-ali" }))
      .rejects.toThrow("booking:slot_unavailable");
    expect(readBookings()).toHaveLength(1);
  });

  it("uses two capable staff for any-staff bookings and assigns one on creation", async () => {
    writeJson("session", customer("customer-ali"));
    const first = await mockBookingService.create(input);
    writeJson("session", customer("customer-other"));
    const second = await mockBookingService.create(input);
    expect(first.staffId).toBeDefined();
    expect(second.staffId).toBeDefined();
    expect(second.staffId).not.toBe(first.staffId);
    writeJson("session", customer("customer-third"));
    await expect(mockBookingService.create(input)).rejects.toThrow("booking:slot_unavailable");
    expect(readBookings()).toHaveLength(2);

    writeJson("session", customer("customer-ali"));
    const paid = await mockBookingService.pay(first.id);
    expect(paid.booking).toMatchObject({ status: "confirmed", staffId: first.staffId });
  });

  it("serializes simultaneous payment success attempts", async () => {
    writeJson("session", customer("customer-ali"));
    const created = await mockBookingService.create({ ...input, staffId: "staff-ali" });
    const results = await Promise.allSettled([
      mockBookingService.pay(created.id),
      mockBookingService.pay(created.id),
    ]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
    expect(readBookings().find((booking) => booking.id === created.id)?.status).toBe("confirmed");
  });

  it("does not confirm payment when another booking takes the same resource", async () => {
    writeJson("session", customer("customer-ali"));
    const first = await mockBookingService.create({ ...input, staffId: "staff-ali" });
    const competing = {
      ...first,
      id: "competing-confirmed",
      customerId: "customer-other",
      status: "confirmed" as const,
      paymentExpiresAt: undefined,
    };
    writeBookings([...readBookings(), competing]);
    await expect(mockBookingService.pay(first.id)).rejects.toThrow("booking:slot_unavailable");
    expect(readPayments().find((payment) => payment.bookingId === first.id)?.status).toBe("pending");
    expect(readBookings().find((booking) => booking.id === first.id)?.status).toBe("checkout");
  });

  it("makes an expired checkout time available again", async () => {
    writeJson("session", customer("customer-ali"));
    await mockBookingService.create({ ...input, staffId: "staff-ali" });
    writeJson("now", "2025-12-10T09:52:00+03:30");
    const availability = await mockBookingService.getAvailability({
      businessId: input.businessId,
      serviceIds: input.serviceIds,
      staffId: "staff-ali",
      date: "2025-12-13",
    });
    expect(availability.slots.some((slot) => slot.startsAt === startsAt)).toBe(true);
  });
});

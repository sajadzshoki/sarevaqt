import { invalidateBusinessCache } from "@/lib/businessCache";
import type { Booking, BookingAvailability, BookingSlot, CancellationResult, PaymentResult } from "@/types/models";
import type { BookingService, CreateBookingInput, SlotRequest } from "../types";

async function json<T>(response: Response): Promise<T> {
  if (!response.ok) throw new Error(`booking: ${response.status}`);
  return (await response.json()) as T;
}

async function mutation<T>(response: Promise<Response>): Promise<T> {
  const result = await json<T>(await response);
  invalidateBusinessCache();
  return result;
}

export const apiBookingService: BookingService = {
  async getSlots(request: SlotRequest): Promise<BookingSlot[]> {
    const params = new URLSearchParams({
      serviceId: request.serviceId,
      date: request.date,
    });
    if (request.staffId) params.set("staffId", request.staffId);
    return json(await fetch(`/api/businesses/${encodeURIComponent(request.businessId)}/slots?${params}`));
  },
  async getAvailability(request): Promise<BookingAvailability> {
    const params = new URLSearchParams({ serviceIds: request.serviceIds.join(",") });
    if (request.date) params.set("date", request.date);
    if (request.staffId) params.set("staffId", request.staffId);
    const result = await json<BookingAvailability>(await fetch(`/api/businesses/${encodeURIComponent(request.businessId)}/availability?${params}`));
    return { ...result, takenSlots: result.takenSlots ?? [] };
  },
  async create(input: CreateBookingInput): Promise<Booking> {
    return mutation<Booking>(fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }));
  },
  async pay(bookingId: string): Promise<PaymentResult> {
    return mutation<PaymentResult>(fetch(`/api/bookings/${encodeURIComponent(bookingId)}/pay`, { method: "POST" }));
  },
  async listMine(): Promise<Booking[]> {
    return json(await fetch("/api/bookings?mine=true"));
  },
  async cancel(bookingId: string, by: "customer" | "business" | "staff"): Promise<CancellationResult> {
    return mutation<CancellationResult>(fetch(`/api/bookings/${encodeURIComponent(bookingId)}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ by }),
    }));
  },
};

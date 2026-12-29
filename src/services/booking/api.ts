import { invalidateBusinessCache } from "@/lib/businessCache";
import type { Booking, BookingAvailability, BookingSlot, CancellationResult, PaymentResult } from "@/types/models";
import type { BookingService, CreateBookingInput, SlotRequest } from "../types";
import { apiRequest } from "../http";

async function mutation<T>(work: Promise<T>): Promise<T> {
  const result = await work;
  invalidateBusinessCache();
  return result;
}

export const apiBookingService: BookingService = {
  getSlots(request: SlotRequest): Promise<BookingSlot[]> {
    const params = new URLSearchParams({
      serviceId: request.serviceId,
      date: request.date,
    });
    if (request.staffId) params.set("staffId", request.staffId);
    return apiRequest(`/businesses/${encodeURIComponent(request.businessId)}/slots?${params}`);
  },
  async getAvailability(request): Promise<BookingAvailability> {
    const params = new URLSearchParams({ serviceIds: request.serviceIds.join(",") });
    if (request.date) params.set("date", request.date);
    if (request.staffId) params.set("staffId", request.staffId);
    const result = await apiRequest<BookingAvailability>(
      `/businesses/${encodeURIComponent(request.businessId)}/availability?${params}`,
    );
    return { ...result, takenSlots: result.takenSlots ?? [] };
  },
  create(input: CreateBookingInput): Promise<Booking> {
    return mutation(apiRequest<Booking>("/bookings", { method: "POST", body: input }));
  },
  pay(bookingId: string): Promise<PaymentResult> {
    return mutation(apiRequest<PaymentResult>(`/bookings/${encodeURIComponent(bookingId)}/pay`, { method: "POST" }));
  },
  listMine(): Promise<Booking[]> {
    return apiRequest("/bookings?mine=true");
  },
  cancel(bookingId: string, by: "customer" | "business" | "staff"): Promise<CancellationResult> {
    return mutation(apiRequest<CancellationResult>(`/bookings/${encodeURIComponent(bookingId)}/cancel`, {
      method: "POST",
      body: { by },
    }));
  },
};

import { readJson, writeJson } from "./store";
import { scenarioNow } from "./scenario";
import { rebaseBookingFixture, relativeSeedBookings } from "./bookingFixtures";
import { findBusinessDetail } from "./businessDirectory";
import { publishBookingNotification } from "@/lib/notifications";
import type { Booking, Payment } from "@/types/models";

export type PaymentOutcome = "succeeded" | "failed";

let bookingMutationQueue: Promise<void> = Promise.resolve();

/**
 * Serialize mock booking read/check/write transactions. The API server must provide the equivalent
 * database transaction; this queue only makes the local mock honor the same atomic contract.
 */
export function withBookingMutationLock<T>(operation: () => Promise<T>): Promise<T> {
  const result = bookingMutationQueue.then(operation);
  bookingMutationQueue = result.then(() => undefined, () => undefined);
  return result;
}

export function readBookings(): Booking[] {
  const stored = readJson<Booking[] | null>("bookings", null);
  return Array.isArray(stored)
    ? stored.map((booking) => rebaseBookingFixture(booking))
    : relativeSeedBookings();
}

export function writeBookings(bookings: Booking[]): void {
  const previous = readBookings();
  const createdAt = scenarioNow().toISOString();
  for (const booking of bookings) {
    const before = previous.find((item) => item.id === booking.id);
    const business = findBusinessDetail(booking.businessId);
    if (!business) continue;
    if (!before) {
      publishBookingNotification("booking.created", { booking, business, createdAt });
    } else if (before.status !== booking.status) {
      publishBookingNotification("booking.status_changed", {
        booking,
        business,
        previousStatus: before.status,
        createdAt,
      });
    }
  }
  writeJson("bookings", bookings);
}

export function readPayments(): Payment[] {
  return readJson<Payment[]>("payments", []);
}

export function writePayments(payments: Payment[]): void {
  writeJson("payments", payments);
}

export function readPaymentOutcome(): PaymentOutcome {
  return readJson<PaymentOutcome>("paymentOutcome", "succeeded");
}

export function writePaymentOutcome(outcome: PaymentOutcome): void {
  writeJson("paymentOutcome", outcome);
}

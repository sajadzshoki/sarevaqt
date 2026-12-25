import seedBookings from "./bookings.json";
import { readJson, writeJson } from "./store";
import type { Booking, Payment } from "@/types/models";

export type PaymentOutcome = "succeeded" | "failed";

export function readBookings(): Booking[] {
  return readJson<Booking[]>("bookings", seedBookings as Booking[]);
}

export function writeBookings(bookings: Booking[]): void {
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

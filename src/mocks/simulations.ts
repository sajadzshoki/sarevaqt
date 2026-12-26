/** Mock-only events for notification design and local payment-outcome control. */
import { readJson, writeJson } from "./store";
import { scenarioNow } from "./scenario";
import { readBookings, writePaymentOutcome } from "./bookingStore";
import { findBusinessDetail } from "./businessDirectory";
import { publishBookingNotification } from "@/lib/notifications";
import type { BookingStatus } from "@/types/models";

export type SimulationKind = "booking.created" | "booking.status_changed" | "payment.succeeded" | "payment.failed";

export interface SimulatedEvent {
  id: string;
  kind: SimulationKind;
  at: string;
}

export function readSimulations(): SimulatedEvent[] {
  return readJson<SimulatedEvent[]>("simulations", []);
}

export function emitSimulation(kind: SimulationKind): SimulatedEvent {
  const event: SimulatedEvent = {
    id: `${Date.now()}-${kind}`,
    kind,
    at: scenarioNow().toISOString(),
  };
  writeJson("simulations", [...readSimulations(), event]);
  if (kind === "payment.succeeded") writePaymentOutcome("succeeded");
  if (kind === "payment.failed") writePaymentOutcome("failed");
  const booking = readBookings()[0];
  const business = booking ? findBusinessDetail(booking.businessId) : null;
  if (booking && business) {
    if (kind === "booking.created") {
      publishBookingNotification("booking.created", {
        booking: { ...booking, id: `simulation-${event.id}`, status: "confirmed" },
        business,
        createdAt: event.at,
      });
    } else {
      const status: BookingStatus = kind === "payment.failed"
        ? "checkout"
        : kind === "payment.succeeded"
          ? "confirmed"
          : booking.status === "confirmed" ? "completed" : "confirmed";
      publishBookingNotification("booking.status_changed", {
        booking: { ...booking, status },
        business,
        previousStatus: booking.status,
        createdAt: event.at,
      });
    }
  }
  window.dispatchEvent(new CustomEvent("sarvaght:simulation", { detail: event }));
  return event;
}

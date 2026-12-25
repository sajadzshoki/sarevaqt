/** Mock-only events emitted by the dev panel for later notification/payment flows. */
import { readJson, writeJson } from "./store";
import { scenarioNow } from "./scenario";
import { writePaymentOutcome } from "./bookingStore";

export type SimulationKind = "booking.created" | "payment.succeeded" | "payment.failed";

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
  window.dispatchEvent(new CustomEvent("sarvaght:simulation", { detail: event }));
  return event;
}

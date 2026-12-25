/**
 * Data scenario chosen in the dev panel (normal, empty, error, slow network)
 * plus an optional custom "now" time. Both persist so they survive a reload;
 * `take-baseline.mjs` pins `now` for deterministic screenshots.
 */
import { readJson, writeJson } from "./store";

export type ScenarioName = "normal" | "empty" | "error" | "slow";

const SLOW_MS = 1500;

export function readScenario(): ScenarioName {
  const name = readJson<string | null>("scenario", null);
  return name === "empty" || name === "error" || name === "slow" ? name : "normal";
}

export function writeScenario(name: ScenarioName): void {
  writeJson("scenario", name);
}

/** The pinned "now" (ISO 8601) if the dev panel set one, otherwise real time. */
export function scenarioNow(): Date {
  const pinned = readJson<string | null>("now", null);
  if (pinned) {
    const date = new Date(pinned);
    if (!Number.isNaN(date.getTime())) return date;
  }
  return new Date();
}

export function writeNow(iso: string | null): void {
  if (iso === null) writeJson("now", null);
  else writeJson("now", iso);
}

/** Awaits before returning data: slow network delays, everything else is a microtask. */
export async function scenarioDelay(): Promise<void> {
  if (readScenario() === "slow") {
    await new Promise((resolve) => window.setTimeout(resolve, SLOW_MS));
  } else {
    await Promise.resolve();
  }
}

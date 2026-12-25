import { useState } from "react";
import usersJson from "@/mocks/users.json";
import { emitSimulation, readSimulations, type SimulatedEvent, type SimulationKind } from "@/mocks/simulations";
import { readScenario, scenarioNow, writeNow, writeScenario, type ScenarioName } from "@/mocks/scenario";
import { resetMockData } from "@/mocks/store";
import { locationService } from "@/services";
import type { City, TestUser } from "@/types/models";
import { createResource, useResource, type Resource } from "./resource";

const citiesResource: Resource<City[]> = createResource(() => locationService.listCities());
const testUsers = usersJson as TestUser[];
const tehranParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tehran",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Value for the dev date/time controls, interpreted as Tehran time by the app. */
function nowInputValue(): string {
  const parts = Object.fromEntries(tehranParts.formatToParts(scenarioNow()).map((part) => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/** Dev-only configuration and mock event helpers; the panel is lazy loaded. */
export function useDevPanel() {
  const [scenario, setScenario] = useState<ScenarioName>(() => readScenario());
  const [lastSimulation, setLastSimulation] = useState<SimulatedEvent | null>(() => {
    const events = readSimulations();
    return events.at(-1) ?? null;
  });
  const cities = useResource(citiesResource);

  const chooseScenario = (name: ScenarioName) => {
    writeScenario(name);
    setScenario(name);
    // Resources are module-level caches; reload to apply the scenario everywhere.
    window.location.reload();
  };

  const chooseNow = (value: string) => {
    if (!value) {
      writeNow(null);
      window.location.reload();
      return;
    }
    const date = new Date(`${value}:00+03:30`);
    if (Number.isNaN(date.getTime())) return;
    writeNow(date.toISOString());
    window.location.reload();
  };

  const simulate = (kind: SimulationKind) => {
    setLastSimulation(emitSimulation(kind));
  };

  return {
    cities,
    testUsers,
    scenario,
    chooseScenario,
    nowValue: nowInputValue(),
    chooseNow,
    reset: resetMockData,
    lastSimulation,
    simulate,
  };
}

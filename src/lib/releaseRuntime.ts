import { Capacitor } from "@capacitor/core";
import { storeConfigs } from "@/config/stores";
import type { ReleaseRuntime, StorePlatform } from "@/types/models";

const simulationKey = "devReleaseSimulation";
const simulationEvent = "sarvaght:release-simulation";
const simulationModes = new Set(["mock", "api-dev", "preview"]);

interface SimulationValue { store: StorePlatform | null; versionCode: number | null }

function simulationAllowed(): boolean {
  return simulationModes.has(import.meta.env.MODE);
}

export function readReleaseSimulation(): SimulationValue {
  if (!simulationAllowed()) return { store: null, versionCode: null };
  try {
    const value = JSON.parse(localStorage.getItem(`sarvaght:${simulationKey}`) ?? "null") as Partial<SimulationValue> | null;
    return {
      store: value?.store === "myket" || value?.store === "bazaar" ? value.store : null,
      versionCode: typeof value?.versionCode === "number" && Number.isInteger(value.versionCode) && value.versionCode > 0
        ? value.versionCode : null,
    };
  } catch {
    return { store: null, versionCode: null };
  }
}

export function writeReleaseSimulation(value: SimulationValue): void {
  if (!simulationAllowed()) return;
  if (!value.store && value.versionCode == null) localStorage.removeItem(`sarvaght:${simulationKey}`);
  else localStorage.setItem(`sarvaght:${simulationKey}`, JSON.stringify(value));
  window.dispatchEvent(new Event(simulationEvent));
}

export const releaseSimulationEvent = simulationEvent;

export async function getReleaseRuntime(): Promise<ReleaseRuntime> {
  const simulation = readReleaseSimulation();
  const build = storeConfigs[__SAR_VAQHT_STORE__];
  const native = Capacitor.isNativePlatform();
  let nativeVersionCode: number | null = null;
  if (native) {
    try {
      // The installed native package is the source of truth, never package.json.
      const { App } = await import("@capacitor/app");
      const info = await App.getInfo();
      const code = Number(info.build);
      if (Number.isInteger(code) && code > 0) nativeVersionCode = code;
    } catch {
      nativeVersionCode = null;
    }
  }
  const platform = simulation.store ?? build.platform;
  const versionCode = simulation.versionCode ?? nativeVersionCode;
  const simulated = Boolean(simulation.store || simulation.versionCode != null);
  return {
    platform,
    versionCode,
    native,
    simulated,
    canCheckUpdate: Boolean(platform && versionCode != null && ((native && build.updateEnabled) || simulated)),
  };
}

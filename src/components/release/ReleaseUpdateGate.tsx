import { useEffect, useState } from "react";
import { releaseSimulationEvent } from "@/lib/releaseRuntime";
import { releaseService } from "@/services";
import type { AppVersion } from "@/types/models";
import { UpdateModal } from "./UpdateModal";

/** Checks only when the runtime explicitly permits native or simulated updates. */
export function ReleaseUpdateGate() {
  const [version, setVersion] = useState<AppVersion | null>(null);
  useEffect(() => {
    let active = true;
    let generation = 0;
    const check = () => {
      const current = ++generation;
      void Promise.resolve().then(() => releaseService.getRuntime()).then((runtime) => {
        if (!active || current !== generation || !runtime.canCheckUpdate) return null;
        return releaseService.getUpdate(runtime);
      }).then((next) => { if (active && current === generation) setVersion(next); })
        .catch(() => { if (active && current === generation) setVersion(null); });
    };
    check();
    window.addEventListener(releaseSimulationEvent, check);
    return () => { active = false; window.removeEventListener(releaseSimulationEvent, check); };
  }, []);
  return <UpdateModal version={version} onClose={() => setVersion(null)} />;
}

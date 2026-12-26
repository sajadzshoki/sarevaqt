import { dismissedReleaseKey } from "./releases";

const key = "sarvaght:dismissedReleaseVersions";

export function readDismissedReleaseIds(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "[]") as unknown;
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function dismissReleaseLocally(platform: string, versionId: string): void {
  const id = dismissedReleaseKey(platform, versionId);
  const current = readDismissedReleaseIds();
  if (!current.includes(id)) {
    try { localStorage.setItem(key, JSON.stringify([...current, id])); } catch { /* storage is optional */ }
  }
}

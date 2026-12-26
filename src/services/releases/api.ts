import { getReleaseRuntime } from "@/lib/releaseRuntime";
import { dismissReleaseLocally, readDismissedReleaseIds } from "@/lib/releasePreferences";
import { selectUpdateVersion } from "@/lib/releases";
import type { AppVersion, ReleaseRuntime, StorePlatform } from "@/types/models";
import type { ReleaseService } from "../types";

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`/api${path}`);
  if (!response.ok) throw new Error(`releases: ${response.status}`);
  return (await response.json()) as T;
}

export const apiReleaseService: ReleaseService = {
  getRuntime() {
    return getReleaseRuntime();
  },

  async getUpdate(runtime: ReleaseRuntime): Promise<AppVersion | null> {
    if (!runtime.canCheckUpdate || !runtime.platform || runtime.versionCode == null) return null;
    const params = new URLSearchParams({ platform: runtime.platform, versionCode: String(runtime.versionCode) });
    const versions = await request<AppVersion[]>(`/releases/published?${params}`);
    return selectUpdateVersion(versions, runtime, readDismissedReleaseIds());
  },

  listRecentReleaseNotes(platform?: StorePlatform): Promise<AppVersion[]> {
    const params = platform ? `?platform=${encodeURIComponent(platform)}` : "";
    return request<AppVersion[]>(`/releases/recent${params}`);
  },

  async dismissOptional(versionId: string): Promise<void> {
    const version = await request<AppVersion>(`/releases/versions/${encodeURIComponent(versionId)}`);
    if (version.mandatory) throw new Error("release:not_dismissible");
    dismissReleaseLocally(version.platform, version.id);
  },
};

import { getReleaseRuntime } from "@/lib/releaseRuntime";
import { dismissReleaseLocally, readDismissedReleaseIds } from "@/lib/releasePreferences";
import { selectUpdateVersion } from "@/lib/releases";
import type { AppVersion, ReleaseRuntime, StorePlatform } from "@/types/models";
import type { ReleaseService } from "../types";
import { apiRequest } from "../http";

export const apiReleaseService: ReleaseService = {
  getRuntime() {
    return getReleaseRuntime();
  },

  async getUpdate(runtime: ReleaseRuntime): Promise<AppVersion | null> {
    if (!runtime.canCheckUpdate || !runtime.platform || runtime.versionCode == null) return null;
    const params = new URLSearchParams({ platform: runtime.platform, versionCode: String(runtime.versionCode) });
    const versions = await apiRequest<AppVersion[]>(`/releases/published?${params}`);
    return selectUpdateVersion(versions, runtime, readDismissedReleaseIds());
  },

  listRecentReleaseNotes(platform?: StorePlatform): Promise<AppVersion[]> {
    const params = platform ? `?platform=${encodeURIComponent(platform)}` : "";
    return apiRequest(`/releases/recent${params}`);
  },

  async dismissOptional(versionId: string): Promise<void> {
    const version = await apiRequest<AppVersion>(`/releases/versions/${encodeURIComponent(versionId)}`);
    if (version.mandatory) throw new Error("release:not_dismissible");
    dismissReleaseLocally(version.platform, version.id);
  },
};

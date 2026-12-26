import { readAppVersions } from "@/mocks/releaseStore";
import { getReleaseRuntime } from "@/lib/releaseRuntime";
import { dismissReleaseLocally, readDismissedReleaseIds } from "@/lib/releasePreferences";
import { selectUpdateVersion } from "@/lib/releases";
import type { AppVersion, ReleaseRuntime, StorePlatform } from "@/types/models";
import type { ReleaseService } from "../types";

export const mockReleaseService: ReleaseService = {
  getRuntime() {
    return getReleaseRuntime();
  },

  getUpdate(runtime: ReleaseRuntime): AppVersion | null {
    return selectUpdateVersion(readAppVersions(), runtime, readDismissedReleaseIds());
  },

  listRecentReleaseNotes(platform?: StorePlatform): AppVersion[] {
    return readAppVersions()
      .filter((version) => version.published && (!platform || version.platform === platform))
      .sort((a, b) => b.versionCode - a.versionCode)
      .slice(0, 10);
  },

  async dismissOptional(versionId: string): Promise<void> {
    const version = readAppVersions().find((item) => item.id === versionId);
    if (!version || version.mandatory) throw new Error("release:not_dismissible");
    dismissReleaseLocally(version.platform, version.id);
  },
};

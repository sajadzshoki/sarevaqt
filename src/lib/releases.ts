import type { AppVersion, ReleaseRuntime } from "@/types/models";

/** Pure update policy shared by mock and API release services. */
export function selectUpdateVersion(
  versions: readonly AppVersion[],
  runtime: ReleaseRuntime,
  dismissedIds: readonly string[],
): AppVersion | null {
  if (!runtime.canCheckUpdate || !runtime.platform || runtime.versionCode == null) return null;
  const candidates = versions.filter((version) =>
    version.published
    && version.platform === runtime.platform
    && version.versionCode > runtime.versionCode!);
  const mandatory = candidates
    .filter((version) => version.mandatory)
    .sort((a, b) => b.versionCode - a.versionCode);
  // A skipped mandatory release remains eligible and can never be dismissed.
  if (mandatory.length) return mandatory[0] ?? null;
  const optional = candidates
    .filter((version) => !version.mandatory
      && !dismissedIds.includes(version.id)
      && !dismissedIds.includes(dismissedReleaseKey(runtime.platform!, version.id)))
    .sort((a, b) => b.versionCode - a.versionCode);
  return optional[0] ?? null;
}

export function dismissedReleaseKey(platform: string, versionId: string): string {
  return `${platform}:${versionId}`;
}

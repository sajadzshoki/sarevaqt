import { describe, expect, it } from "vitest";
import { selectUpdateVersion } from "./releases";
import type { AppVersion, ReleaseRuntime } from "@/types/models";

const runtime: ReleaseRuntime = { platform: "myket", versionCode: 10, native: true, simulated: false, canCheckUpdate: true };
const version = (id: string, code: number, mandatory = false, platform: "myket" | "bazaar" = "myket"): AppVersion => ({
  id, versionCode: code, versionName: String(code), releaseNotesMarkdown: "notes", platform,
  storeUrl: "https://myket.ir/app/ir.sarevaqt.app", mandatory, published: true,
  createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z",
});

describe("release update policy", () => {
  it("ignores other platforms, unpublished and older versions", () => {
    const versions = [version("old", 9), version("other", 99, false, "bazaar"), { ...version("draft", 20), published: false }];
    expect(selectUpdateVersion(versions, runtime, [])).toBeNull();
  });

  it("keeps a skipped mandatory version ahead of optional releases", () => {
    const versions = [version("mandatory", 11, true), version("optional", 12)];
    expect(selectUpdateVersion(versions, runtime, ["mandatory"])?.id).toBe("mandatory");
  });

  it("dismisses an optional version once without hiding a later one", () => {
    const versions = [version("optional", 11), version("later", 12)];
    expect(selectUpdateVersion(versions, runtime, ["optional"])?.id).toBe("later");
    expect(selectUpdateVersion([versions[0]!], runtime, ["optional"])).toBeNull();
    expect(selectUpdateVersion([versions[0]!], runtime, ["myket:optional"])).toBeNull();
  });

  it("never checks on an ordinary web runtime", () => {
    expect(selectUpdateVersion([version("new", 11)], { ...runtime, native: false, canCheckUpdate: false }, [])).toBeNull();
  });
});

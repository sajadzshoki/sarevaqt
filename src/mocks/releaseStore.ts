import { readJson, writeJson } from "./store";
import { scenarioNow } from "./scenario";
import type { AppVersion } from "@/types/models";

function seedVersions(): AppVersion[] {
  const now = scenarioNow().toISOString();
  return [
    { id: "version-myket-10", versionCode: 10, versionName: "1.0.0", releaseNotesMarkdown: "## نسخهٔ ۱٫۰٫۰\n\n- انتشار اولیهٔ سر وقت در مایکت", platform: "myket", storeUrl: "https://myket.ir/app/ir.sarevaqt.app", mandatory: false, published: true, createdAt: now, updatedAt: now },
    { id: "version-myket-11", versionCode: 11, versionName: "1.1.0", releaseNotesMarkdown: "## نسخهٔ ۱٫۱٫۰\n\n- بهبود صفحه‌های اطلاعاتی\n- رفع اشکال رزرو نوبت", platform: "myket", storeUrl: "https://myket.ir/app/ir.sarevaqt.app", mandatory: true, published: true, createdAt: now, updatedAt: now },
    { id: "version-bazaar-9", versionCode: 9, versionName: "1.0.0", releaseNotesMarkdown: "## نسخهٔ ۱٫۰٫۰\n\n- انتشار اولیه در بازار", platform: "bazaar", storeUrl: "https://bazaar.ir/app/ir.sarevaqt.app", mandatory: false, published: true, createdAt: now, updatedAt: now },
    { id: "version-bazaar-10", versionCode: 10, versionName: "1.1.0", releaseNotesMarkdown: "## نسخهٔ ۱٫۱٫۰\n\n- به‌روزرسانی در دست انتشار", platform: "bazaar", storeUrl: "https://bazaar.ir/app/ir.sarevaqt.app", mandatory: false, published: false, createdAt: now, updatedAt: now },
  ];
}

export function readAppVersions(): AppVersion[] {
  const stored = readJson<AppVersion[] | null>("appVersions", null);
  return stored ?? seedVersions();
}

export function writeAppVersions(versions: AppVersion[]): AppVersion[] {
  writeJson("appVersions", versions);
  return versions;
}

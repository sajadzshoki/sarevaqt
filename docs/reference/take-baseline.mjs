/**
 * Takes the visual baseline: the three screens × both themes at 390px,
 * saved to docs/reference/baseline/<screen>-<theme>.png.
 *
 * The shots are deterministic: reduced motion is emulated (entrance, count-up,
 * chart and float all settle at their final state), the theme comes from the
 * system preference at load, and the dev-only panel is hidden so the
 * baseline contains the app only.
 *
 * Run (needs `playwright-core` and `@sparticuz/chromium` installed anywhere —
 * not app dependencies):
 *
 *   APP_URL=http://127.0.0.1:5173 OUT_DIR=docs/reference/baseline \
 *     LD_LIBRARY_PATH=/tmp/al2023/lib node docs/reference/take-baseline.mjs
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import spart from "@sparticuz/chromium";

const APP_URL = process.env.APP_URL ?? "http://127.0.0.1:5173";
const OUT_DIR = process.env.OUT_DIR ?? "docs/reference/baseline";

/** Accessible names of the dev-panel screen shortcuts (see src/i18n/fa.json). */
const SCREEN_BUTTON = {
  business: "صفحه کسب‌وکار",
  manage: "مدیریت",
};
const OPEN_CONTROL = "باز کردن کنترل پیش‌نمایش";

const browser = await chromium.launch({
  executablePath: await spart.executablePath(),
  args: spart.args,
  headless: true,
});

mkdirSync(OUT_DIR, { recursive: true });

for (const theme of ["light", "dark"]) {
  for (const screen of ["home", "business", "manage"]) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      colorScheme: theme,
      reducedMotion: "reduce",
      locale: "fa-IR",
    });
    const page = await context.newPage();
    // Pin the mock clock to the seeded baseline date. The app itself still uses
    // the real/scenario time; this only keeps visual comparisons deterministic.
    await page.addInitScript(({ screen }) => {
      localStorage.setItem("sarvaght:now", JSON.stringify("2025-12-10T09:41:00+03:30"));
      // Management data is owner-only now; public screens keep the guest fixture.
      if (screen === "manage") {
        localStorage.setItem("sarvaght:session", JSON.stringify({
          role: "business",
          userId: "owner-aria",
          cityId: "tehran",
          businessId: "aria-beauty",
        }));
      }
    }, { screen });
    await page.goto(APP_URL, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);

    if (screen !== "home") {
      const open = page.getByRole("button", { name: OPEN_CONTROL });
      if (await open.isVisible()) await open.click();
      await page.getByRole("button", { name: SCREEN_BUTTON[screen], exact: true }).click();
      await page.waitForTimeout(300);
    }
    if (screen === "manage") {
      await page.getByRole("heading", { name: "مدیریت کسب‌وکار", exact: true }).waitFor();
    }

    // The dev panel is a dev tool, not part of the app design.
    await page.addStyleTag({ content: ".vt-tool{display:none !important}" });

    await page.evaluate(() =>
      Promise.all(
        [...document.images].map((img) =>
          img.complete ? null : new Promise((resolve) => {
            img.onload = img.onerror = resolve;
          }),
        ),
      ),
    );

    // Grow the viewport to the whole page so fixed bars sit on the true edges.
    const height = await page.evaluate(() =>
      Math.min(document.documentElement.scrollHeight, 6000),
    );
    await page.setViewportSize({ width: 390, height });
    await page.waitForTimeout(200);

    const file = path.join(OUT_DIR, `${screen}-${theme}.png`);
    await page.screenshot({ path: file });
    console.log(`✓ ${file} (${390}×${height})`);
    await context.close();
  }
}

await browser.close();

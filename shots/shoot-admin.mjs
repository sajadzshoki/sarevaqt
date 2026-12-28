import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const BASE = "http://127.0.0.1:5174";
const session = {
  role: "admin",
  userId: "admin-1",
  adminAuthenticated: true,
  cityId: "tehran",
  citySelected: true,
  neighborhoodId: null,
  phone: "09120000004",
  name: "مدیر پلتفرم",
};

const pages = [
  ["overview", "/admin"],
  ["businesses", "/admin/businesses"],
  ["users", "/admin/users"],
  ["bookings", "/admin/bookings"],
  ["finance", "/admin/finance"],
  ["finance-ledger", "/admin/finance?tab=ledger"],
  ["finance-settlements", "/admin/finance?tab=settlements"],
  ["finance-report", "/admin/finance?tab=report"],
  ["packages", "/admin/packages"],
  ["campaigns", "/admin/campaigns"],
  ["locations", "/admin/locations"],
  ["categories", "/admin/categories"],
  ["content-about", "/admin/content/about"],
  ["content-terms", "/admin/content/terms"],
  ["content-privacy", "/admin/content/privacy"],
  ["support", "/admin/support"],
  ["feedback", "/admin/feedback"],
  ["feedback-categories", "/admin/feedback-categories"],
  ["app-versions", "/admin/app-versions"],
  ["reviews", "/admin/reviews"],
  ["notifications", "/admin/notifications"],
  ["home-banner", "/admin/home-banner"],
  ["settings", "/admin/settings"],
  ["admins", "/admin/admins"],
  ["activity", "/admin/activity"],
];

const browser = await puppeteer.launch({
  executablePath: await chromium.executablePath(),
  args: [...chromium.args, "--no-sandbox", "--disable-dev-shm-usage"],
  headless: true,
});

async function shoot(name, path, interact) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.evaluateOnNewDocument((seed) => {
    localStorage.setItem("sarvaght:session", JSON.stringify(seed));
    // Demo-only seeds so intentionally-empty stores render representative rows.
    localStorage.setItem("sarvaght:packages", JSON.stringify([
      { id: "pkg-basic", name: "پکیج پایه", price: 490000, durationDays: 30, limits: { maxServices: 5 }, featureFlags: ["online_booking"], active: true, createdAt: "2025-11-01T09:00:00.000Z" },
      { id: "pkg-pro", name: "پکیج حرفه‌ای", price: 1490000, durationDays: 30, limits: { maxServices: 20, maxDailyBookings: 50 }, featureFlags: ["online_booking", "promoted"], active: true, createdAt: "2025-11-05T09:00:00.000Z" },
    ]));
    localStorage.setItem("sarvaght:businessPackages", JSON.stringify([
      { id: "bp-1", businessId: "aria-beauty", packageId: "pkg-basic", packageName: "پکیج پایه", packagePrice: 490000, status: "active", createdAt: "2025-12-01T09:00:00.000Z", expiresAt: "2027-06-01T09:00:00.000Z" },
    ]));
    localStorage.setItem("sarvaght:adminActivity", JSON.stringify([
      { id: "activity-seed-1", actorId: "admin-1", actorName: "مدیر پلتفرم", section: "businesses", action: "business.approved", subjectId: "aria-beauty", subjectName: "سالن زیبایی آریا", createdAt: "2025-12-20T09:00:00.000Z" },
      { id: "activity-seed-2", actorId: "admin-1", actorName: "مدیر پلتفرم", section: "finance", action: "settlement.recorded", subjectId: "settlement-seed", subjectName: "aria-beauty", createdAt: "2025-12-21T10:00:00.000Z", metadata: { amount: "90000", bankReference: "TRX-1001" } },
      { id: "activity-seed-3", actorId: "admin-1", actorName: "مدیر پلتفرم", section: "reviews", action: "review.hidden", subjectId: "review-seed", subjectName: "علی مشتری", createdAt: "2025-12-22T11:00:00.000Z", metadata: { reason: "محتوای نامناسب" } },
    ]));
    localStorage.setItem("sarvaght:campaigns", JSON.stringify([
      { id: "campaign-seed-1", title: "جشنواره زمستانی", limit: 50, usedCount: 12, active: true, createdAt: "2025-12-01T09:00:00.000Z" },
      { id: "campaign-seed-2", title: "معرفی خدمات جدید", limit: 10, usedCount: 10, active: false, createdAt: "2025-11-15T09:00:00.000Z" },
    ]));
    localStorage.setItem("sarvaght:notifications", JSON.stringify([
      { id: "notification-seed-1", kind: "booking.created", recipientUserId: "customer-ali", bookingId: "booking-seed-1", businessId: "aria-beauty", businessName: "سالن زیبایی آریا", status: "confirmed", titleKey: "notifications.createdTitle", messageKey: "notifications.createdMessage", createdAt: "2025-12-20T09:00:00.000Z", read: false },
      { id: "notification-seed-2", kind: "booking.status_changed", recipientUserId: "customer-ali", bookingId: "booking-seed-1", businessId: "aria-beauty", businessName: "سالن زیبایی آریا", status: "completed", previousStatus: "confirmed", titleKey: "notifications.statusTitle", messageKey: "notifications.statusMessage", createdAt: "2025-12-21T09:00:00.000Z", read: true },
      { id: "notification-seed-3", kind: "announcement", recipientUserId: "customer-ali", businessId: "", businessName: "", titleKey: "notifications.createdTitle", messageKey: "notifications.createdMessage", title: "جشنواره زمستانی", body: "تا ۵۰٪ تخفیف روی خدمات زیبایی فعال شد.", createdAt: "2025-12-22T09:00:00.000Z", read: false },
      { id: "notification-seed-4", kind: "business.status_changed", recipientUserId: "business-sara", businessId: "aria-beauty", businessName: "سالن زیبایی آریا", businessStatus: "approved", titleKey: "notifications.businessStatusTitle", messageKey: "notifications.businessStatusMessage", createdAt: "2025-12-19T09:00:00.000Z", read: true },
    ]));
  }, session);
  page.on("pageerror", (error) => console.log(`[pageerror:${name}] ${error.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") console.log(`[console:${name}] ${msg.text().slice(0, 200)}`);
  });
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle0", timeout: 30000 }).catch(() => null);
  await new Promise((resolve) => setTimeout(resolve, 1600));
  if (interact === "firstRow") {
    await page.$$eval("tbody tr", (rows) => rows[0]?.dispatchEvent(new MouseEvent("click", { bubbles: true }))).catch(() => null);
    await new Promise((resolve) => setTimeout(resolve, 900));
  }
  await page.screenshot({ path: `../screenshots/admin/${name}.png` });
  const title = await page.title();
  const h1 = await page.$eval("h1", (el) => el.textContent?.trim() ?? "").catch(() => "");
  console.log(`${name}: title="${title.slice(0, 40)}" h1="${h1.slice(0, 40)}"`);
  await page.close();
}

const only = process.argv[2]?.split(",") ?? null;
for (const [name, path] of pages) {
  if (only && !only.includes(name)) continue;
  await shoot(name, path);
}
await shoot("users-detail", "/admin/users", "firstRow");
await shoot("bookings-detail", "/admin/bookings", "firstRow");

await browser.close();
console.log("DONE");

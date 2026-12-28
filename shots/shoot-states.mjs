import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const BASE = "http://127.0.0.1:5174";

const customerAli = {
  role: "customer", userId: "customer-ali", cityId: "tehran", citySelected: true,
  neighborhoodId: null, phone: "09120000001", name: "علی مشتری",
};
const customerNew = {
  role: "customer", userId: "customer-new-1", cityId: "tehran", citySelected: true,
  neighborhoodId: null, phone: "09120000009", name: "کاربر جدید",
};
const businessSara = {
  role: "business", userId: "business-sara", cityId: "tehran", citySelected: true,
  neighborhoodId: null, phone: "09120000002", name: "سارا محمدی",
  businessId: "aria-beauty", businessMode: "booking",
};

const browser = await puppeteer.launch({
  executablePath: await chromium.executablePath(),
  args: [...chromium.args, "--no-sandbox", "--disable-dev-shm-usage"],
});

async function openShot(name, path, seed, afterLoad) {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument((s) => {
    localStorage.setItem("sarvaght:session", JSON.stringify(s.session));
    localStorage.setItem("sarvaght:scenario", JSON.stringify(s.scenario));
    localStorage.setItem("sarevaqt:theme", "light");
    for (const [k, v] of Object.entries(s.extra ?? {})) localStorage.setItem(k, JSON.stringify(v));
  }, seed);
  page.on("pageerror", (error) => console.log(`[pageerror:${name}] ${error.message}`));
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle0", timeout: 30000 }).catch(() => null);
  await new Promise((resolve) => setTimeout(resolve, 2000));
  if (afterLoad) await afterLoad(page);
  await new Promise((resolve) => setTimeout(resolve, 700));
  await page.screenshot({ path: `../screenshots/${name}.png` });
  console.log(`${name}: shot`);
  await page.close();
}

// Error state with retry artwork (scenario=error on Appointments)
await openShot("error-retry", "/appointments", { session: customerAli, scenario: "error" });

// Same error screen after the browser goes offline -> offline artwork + message
await openShot("error-offline", "/appointments", { session: customerAli, scenario: "error" }, async (page) => {
  await page.emulateNetworkConditions({ offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 }).catch(() => null);
  await page.evaluate(() => window.dispatchEvent(new Event("offline"))).catch(() => null);
});

// Owner panel with the business pending admin approval (detail override seed)
await openShot("business-pending", "/business/aria-beauty/manage", {
  session: businessSara,
  scenario: "normal",
  extra: { "sarvaght:business-detail:aria-beauty": { status: "pending" } },
});

// Favorites empty for a customer with no favorites
await openShot("favorites-empty", "/profile/favorites", { session: customerNew, scenario: "normal" });

await browser.close();
console.log("DONE");

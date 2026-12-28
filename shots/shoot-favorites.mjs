import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const BASE = "http://127.0.0.1:5174";
const session = {
  role: "customer", userId: "customer-ali", cityId: "tehran", citySelected: true,
  neighborhoodId: null, phone: "09120000001", name: "علی مشتری",
};

const browser = await puppeteer.launch({
  executablePath: await chromium.executablePath(),
  args: [...chromium.args, "--no-sandbox", "--disable-dev-shm-usage"],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.evaluateOnNewDocument((seed) => {
  localStorage.setItem("sarvaght:session", JSON.stringify(seed));
  localStorage.setItem("sarevaqt:theme", "light");
}, session);
page.on("pageerror", (error) => console.log(`[pageerror] ${error.message}`));
await page.goto(`${BASE}/profile/favorites`, { waitUntil: "networkidle0", timeout: 30000 }).catch(() => null);
await new Promise((resolve) => setTimeout(resolve, 2000));
await page.screenshot({ path: "../screenshots/favorites-tabs.png" });
console.log("default tab shot");

// Switch to the online-booking tab and shoot the filtered state
await page.$$eval('[role="tab"]', (tabs) => tabs[1]?.click());
await new Promise((resolve) => setTimeout(resolve, 900));
await page.screenshot({ path: "../screenshots/favorites-tabs-booking.png" });
console.log("booking tab shot");

await browser.close();
console.log("DONE");

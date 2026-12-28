import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const BASE = "http://127.0.0.1:5174";
const session = {
  role: "customer",
  userId: "customer-ali",
  cityId: "tehran",
  citySelected: true,
  neighborhoodId: null,
  phone: "09120000001",
  name: "علی مشتری",
};

const browser = await puppeteer.launch({
  executablePath: await chromium.executablePath(),
  args: [...chromium.args, "--no-sandbox", "--disable-dev-shm-usage"],
});

for (const theme of ["light", "dark"]) {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument((seed) => {
    localStorage.setItem("sarvaght:session", JSON.stringify(seed));
    localStorage.setItem("sarevaqt:theme", seed.theme);
  }, { ...session, theme });
  page.on("pageerror", (error) => console.log(`[pageerror:${theme}] ${error.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") console.log(`[console:${theme}] ${msg.text().slice(0, 200)}`);
  });
  await page.goto(`${BASE}/`, { waitUntil: "networkidle0", timeout: 30000 }).catch(() => null);
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // Locate the category grid (section with many image buttons) and shoot it.
  const found = await page.evaluate(() => {
    const el = [...document.querySelectorAll("section")].find((s) => s.querySelectorAll("button img").length >= 5);
    if (!el) return false;
    const y = el.getBoundingClientRect().top + window.scrollY - 90;
    window.scrollTo(0, Math.max(0, y));
    return true;
  }).catch(() => false);
  await new Promise((resolve) => setTimeout(resolve, 800));
  if (found) {
    await page.screenshot({ path: `../screenshots/home-categories-grid-${theme}.png` }).catch(() => null);
    console.log(`${theme}: grid viewport shot`);
  } else {
    console.log(`${theme}: GRID NOT FOUND`);
  }
  await page.screenshot({ path: `../screenshots/home-categories-${theme}.png`, fullPage: true });
  console.log(`${theme}: full page shot, title="${(await page.title()).slice(0, 40)}"`);
  await page.close();
}

await browser.close();
console.log("DONE");

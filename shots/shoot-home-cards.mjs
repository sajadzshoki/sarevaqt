import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const BASE = "http://127.0.0.1:5174";
const suffix = process.argv[2] ?? "after";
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
    localStorage.setItem("sarvaght:session", JSON.stringify(seed.session));
    localStorage.setItem("sarevaqt:theme", seed.theme);
  }, { session, theme });
  page.on("pageerror", (error) => console.log(`[pageerror:${theme}] ${error.message}`));
  await page.goto(`${BASE}/`, { waitUntil: "networkidle0", timeout: 30000 }).catch(() => null);
  await new Promise((resolve) => setTimeout(resolve, 2200));

  // Scroll the first business-card carousel into view and report card widths.
  const info = await page.evaluate(() => {
    const card = document.querySelector("article");
    if (!card) return null;
    card.scrollIntoView({ block: "start" });
    window.scrollBy(0, -70);
    const li = card.closest("li");
    return {
      liWidth: li ? Math.round(li.getBoundingClientRect().width) : null,
      cardWidth: Math.round(card.getBoundingClientRect().width),
    };
  }).catch(() => null);
  await new Promise((resolve) => setTimeout(resolve, 900));
  await page.screenshot({ path: `../screenshots/home-cards-${suffix}-${theme}.png` }).catch(() => null);
  console.log(`${theme}: ${JSON.stringify(info)}`);
  await page.close();
}

await browser.close();
console.log("DONE");

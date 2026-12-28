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
  await new Promise((resolve) => setTimeout(resolve, 2500));

  // Scroll the «کسب‌وکارهای نزدیک» carousel section into view (header near top,
  // cards + the section below visible so any clipped shadow shows).
  const found = await page.evaluate(() => {
    const sections = [...document.querySelectorAll("section")];
    const target = sections.find((s) => s.querySelector("ul[data-carousel]") && s.textContent.includes("نزدیک")) ?? sections.find((s) => s.querySelector("ul[data-carousel]"));
    if (!target) return false;
    const y = target.getBoundingClientRect().top + window.scrollY - 96;
    window.scrollTo(0, Math.max(0, y));
    return true;
  }).catch(() => false);
  await new Promise((resolve) => setTimeout(resolve, 900));
  await page.screenshot({ path: `../screenshots/home-shadow-${suffix}-${theme}.png` }).catch(() => null);
  console.log(`${theme}: found=${found}`);
  await page.close();
}

await browser.close();
console.log("DONE");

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

for (const [name, path] of [
  ["business-upcoming", "/business/aria-beauty"],
  ["business-no-upcoming", "/business/sport-life"],
]) {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument((seed) => {
    localStorage.setItem("sarvaght:session", JSON.stringify(seed));
    localStorage.setItem("sarevaqt:theme", "light");
  }, session);
  page.on("pageerror", (error) => console.log(`[pageerror:${name}] ${error.message}`));
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle0", timeout: 30000 }).catch(() => null);
  await new Promise((resolve) => setTimeout(resolve, 2200));
  await page.screenshot({ path: `../screenshots/${name}.png` });
  console.log(`${name}: shot`);
  await page.close();
}

await browser.close();
console.log("DONE");

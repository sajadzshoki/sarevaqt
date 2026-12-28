import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const BASE = "http://127.0.0.1:5174";

const customer = (userId, name, phone) => ({
  role: "customer", userId, cityId: "tehran", citySelected: true,
  neighborhoodId: null, phone, name,
});
const businessSara = {
  role: "business", userId: "business-sara", cityId: "tehran", citySelected: true,
  neighborhoodId: null, phone: "09120000002", name: "سارا محمدی",
  businessId: "aria-beauty", businessMode: "booking",
};

const shots = [
  ["appointments-empty", "/appointments", customer("customer-ali", "علی مشتری", "09120000001"), "empty", "appointments"],
  ["search-empty", "/search?q=zzzzqq", customer("customer-ali", "علی مشتری", "09120000001"), "normal", "search"],
  ["reviews-empty", "/profile/reviews", customer("customer-new-1", "کاربر جدید", "09120000009"), "normal", "reviews"],
  ["manage-appointments-empty", "/business/aria-beauty/manage/appointments", businessSara, "empty", "manage-appointments"],
  ["home-hero", "/", customer("customer-ali", "علی مشتری", "09120000001"), "normal", null],
];

const browser = await puppeteer.launch({
  executablePath: await chromium.executablePath(),
  args: [...chromium.args, "--no-sandbox", "--disable-dev-shm-usage"],
});

for (const [name, path, session, scenario, imgKey] of shots) {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument((seed) => {
    localStorage.setItem("sarvaght:session", JSON.stringify(seed.session));
    localStorage.setItem("sarvaght:scenario", JSON.stringify(seed.scenario));
    localStorage.setItem("sarevaqt:theme", "light");
  }, { session, scenario });
  page.on("pageerror", (error) => console.log(`[pageerror:${name}] ${error.message}`));
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle0", timeout: 30000 }).catch(() => null);
  await new Promise((resolve) => setTimeout(resolve, 2000));

  if (imgKey) {
    const found = await page.evaluate((key) => {
      const img = [...document.querySelectorAll("img")].find((i) => i.src.includes(key));
      if (!img) return false;
      const y = img.getBoundingClientRect().top + window.scrollY - 160;
      window.scrollTo(0, Math.max(0, y));
      return true;
    }, imgKey).catch(() => false);
    await new Promise((resolve) => setTimeout(resolve, 800));
    console.log(`${name}: illustration ${imgKey} ${found ? "FOUND" : "NOT FOUND"}`);
  }
  await page.screenshot({ path: `../screenshots/${name}.png` });
  console.log(`${name}: shot`);
  await page.close();
}

await browser.close();
console.log("DONE");

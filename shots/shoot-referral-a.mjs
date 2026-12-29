import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const BASE = "http://127.0.0.1:5174";
const ali = {
  role: "customer", userId: "customer-ali", cityId: "tehran", citySelected: true,
  neighborhoodId: null, phone: "09120000001", name: "علی مشتری",
};
const owner = {
  role: "business", userId: "owner-aria", cityId: "tehran", citySelected: true,
  neighborhoodId: null, phone: "09120000002", name: "صاحب سالن آریا", businessId: "aria-beauty", businessMode: "booking",
};
const admin = {
  role: "admin", userId: "admin-1", adminAuthenticated: true, cityId: "tehran", citySelected: true,
  neighborhoodId: null, phone: "09120000004", name: "مدیر پلتفرم",
};

const browser = await puppeteer.launch({
  executablePath: await chromium.executablePath(),
  args: [...chromium.args, "--no-sandbox", "--disable-dev-shm-usage"],
});

async function newPage(session, theme = "light", width = 390, height = 844) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 2, isMobile: width < 600, hasTouch: width < 600 });
  await page.evaluateOnNewDocument((seed) => {
    if (seed.session) localStorage.setItem("sarvaght:session", JSON.stringify(seed.session));
    localStorage.setItem("sarevaqt:theme", seed.theme);
  }, { session, theme });
  page.on("pageerror", (error) => console.log(`[pageerror] ${error.message}`));
  return page;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 1) Invite page (ali): scrape his code for the login shots below.
let aliCode = "";
for (const theme of ["light", "dark"]) {
  const page = await newPage(ali, theme);
  await page.goto(`${BASE}/profile/invite`, { waitUntil: "networkidle0", timeout: 30000 }).catch(() => null);
  await wait(2200);
  if (theme === "light") {
    aliCode = await page.evaluate(() => {
      const el = [...document.querySelectorAll("p")].find((node) => /^[A-Z0-9]{5}$/.test(node.textContent.trim()));
      return el ? el.textContent.trim() : "";
    }).catch(() => "");
  }
  await page.screenshot({ path: `../screenshots/referral-invite-a-${theme}.png` });
  console.log(`invite-${theme}: code=${aliCode}`);
  await page.close();
}

// 2) Login prefilled from ?ref= (guest): valid hint after blur, then invalid format.
{
  const page = await newPage(null, "light");
  await page.goto(`${BASE}/auth/login?ref=${aliCode}`, { waitUntil: "networkidle0", timeout: 30000 }).catch(() => null);
  await wait(1800);
  await page.click('input[inputmode="tel"]').catch(() => null);
  await wait(900);
  await page.screenshot({ path: "../screenshots/referral-login-valid.png" });
  console.log("login-valid: shot");
  await page.close();

  const bad = await newPage(null, "light");
  await bad.goto(`${BASE}/auth/login?ref=AB1`, { waitUntil: "networkidle0", timeout: 30000 }).catch(() => null);
  await wait(1800);
  await bad.click('input[inputmode="tel"]').catch(() => null);
  await wait(600);
  await bad.screenshot({ path: "../screenshots/referral-login-invalid.png" });
  console.log("login-invalid: shot");
  await bad.close();
}

// 3) Signup flow: new phone + OTP keeps ?ref= into the details screen (prefilled).
{
  const page = await newPage(null, "light");
  await page.goto(`${BASE}/auth/login?ref=${aliCode}`, { waitUntil: "networkidle0", timeout: 30000 }).catch(() => null);
  await wait(1500);
  await page.type('input[inputmode="tel"]', "09129998877", { delay: 40 }).catch(() => null);
  await wait(300);
  const buttons = await page.$$("button[type=submit]");
  if (buttons[0]) await buttons[0].click().catch(() => null);
  await wait(1800);
  // OTP: fill the four boxes; auto-verify navigates to the details screen.
  await page.keyboard.type("1234", { delay: 60 }).catch(() => null);
  await wait(1500);
  await page.focus("input").catch(() => null);
  await page.keyboard.type("1234", { delay: 60 }).catch(() => null);
  await wait(2500);
  await page.screenshot({ path: "../screenshots/referral-signup-role.png" });
  console.log(`signup-role: url=${page.url()}`);
  await page.close();
}

// 4) Business panel referral card (owner-aria).
{
  const page = await newPage(owner, "light");
  await page.goto(`${BASE}/business`, { waitUntil: "networkidle0", timeout: 30000 }).catch(() => null);
  await wait(2200);
  await page.evaluate(() => {
    const el = [...document.querySelectorAll("*")].find((node) => node.children.length === 0 && node.textContent.includes("کد دعوت کسب‌وکار"));
    el?.scrollIntoView({ block: "center" });
  }).catch(() => null);
  await wait(900);
  await page.screenshot({ path: "../screenshots/referral-business-panel.png" });
  console.log("business-panel: shot");
  await page.close();
}

// 5) Admin referrals (desktop width).
{
  const page = await newPage(admin, "light", 1280, 850);
  await page.goto(`${BASE}/admin/referrals`, { waitUntil: "networkidle0", timeout: 30000 }).catch(() => null);
  await wait(2500);
  await page.screenshot({ path: "../screenshots/referral-admin.png" });
  console.log("admin: shot");
  await page.close();
}

await browser.close();
console.log("DONE");

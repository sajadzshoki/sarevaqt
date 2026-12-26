import { readJson, writeJson } from "./store";
import { scenarioNow } from "./scenario";
import type { ContentPage, ContentSlug } from "@/types/models";

const fallbackPages: ContentPage[] = [
  {
    id: "content-about",
    slug: "about",
    title: "دربارهٔ سر وقت",
    markdown: "## سر وقت چیست؟\n\nسر وقت یک اپلیکیشن فارسی برای پیدا کردن کسب‌وکار و رزرو آنلاین نوبت است.\n\n- خدمات و کسب‌وکارها را ببینید.\n- نوبت خود را مدیریت کنید.\n- نظرات و علاقه‌مندی‌هایتان را نگه دارید.",
    updatedAt: scenarioNow().toISOString(),
  },
  {
    id: "content-terms",
    slug: "terms",
    title: "قوانین و مقررات استفاده",
    markdown: "## قوانین استفاده از سر وقت\n\nبا استفاده از این اپلیکیشن، اطلاعات خود را دقیق وارد کنید و از حساب کاربری امن نگه‌داری کنید.\n\n- رزروها بر اساس وضعیت و سیاست هر کسب‌وکار انجام می‌شوند.\n- مسئولیت اطلاعات حساب با کاربر است.\n- برای راهنمایی می‌توانید از بخش پشتیبانی پروفایل استفاده کنید.",
    updatedAt: scenarioNow().toISOString(),
  },
  {
    id: "content-privacy",
    slug: "privacy",
    title: "حریم خصوصی",
    markdown: "## حریم خصوصی سر وقت\n\nما فقط اطلاعات لازم برای ارائهٔ سرویس را پردازش می‌کنیم.\n\n### چه داده‌ای و چرا؟\n\nشمارهٔ موبایل برای ورود، نام برای نمایش پروفایل و اطلاعات نوبت برای ارائهٔ رزرو استفاده می‌شود.\n\n### تا کی و با چه کسی؟\n\nداده‌ها تا زمانی که برای ارائهٔ سرویس و الزامات قانونی لازم باشند نگهداری می‌شوند. اطلاعات مالی یا مدارک فقط برای افراد مجاز در اختیار قرار می‌گیرند.\n\n- اطلاعات تماس و موقعیت دقیق کسب‌وکارهای آنلاین طبق سیاست حریم تماس محافظت می‌شوند.\n- برای درخواست دربارهٔ داده‌های خود از راه پشتیبانی پروفایل اقدام کنید.",
    updatedAt: scenarioNow().toISOString(),
  },
];

export function readContentPages(): ContentPage[] {
  const stored = readJson<ContentPage[] | null>("contentPages", null);
  if (stored) {
    const bySlug = new Map(stored.map((page) => [page.slug, page]));
    return fallbackPages.map((page) => bySlug.get(page.slug) ?? page);
  }
  return fallbackPages.map((page) => ({ ...page }));
}

export function writeContentPage(page: ContentPage): ContentPage[] {
  const current = readContentPages();
  const next = current.map((item) => item.slug === page.slug ? { ...page, updatedAt: scenarioNow().toISOString() } : item);
  writeJson("contentPages", next);
  return next;
}

export function contentPageBySlug(slug: ContentSlug): ContentPage | null {
  return readContentPages().find((page) => page.slug === slug) ?? null;
}

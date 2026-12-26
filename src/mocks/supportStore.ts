import { readJson, writeJson } from "./store";
import type { SupportContent } from "@/types/models";

const fallbackSupport: SupportContent = {
  phone: "02188776655",
  items: [
    {
      id: "faq-booking",
      question: "چطور نوبت رزرو کنم؟",
      answer: "کسب‌وکار موردنظر را پیدا کنید، خدمت و زمان موردنظر را انتخاب کنید و رزرو را ثبت کنید.",
    },
    {
      id: "faq-cancel",
      question: "چطور نوبت را لغو کنم؟",
      answer: "از بخش نوبت‌های من، نوبت موردنظر را باز کنید و گزینه لغو را انتخاب کنید.",
    },
    {
      id: "faq-support",
      question: "اگر مشکلی داشتم چطور پشتیبانی شوم؟",
      answer: "با شماره پشتیبانی همین صفحه تماس بگیرید تا راهنمایی شوید.",
    },
  ],
};

function copySupport(value: SupportContent): SupportContent {
  return { phone: value.phone, items: value.items.map((item) => ({ ...item })) };
}

export function readSupportContent(): SupportContent {
  const stored = readJson<SupportContent | null>("supportContent", null);
  if (!stored || typeof stored.phone !== "string" || !Array.isArray(stored.items)) {
    return copySupport(fallbackSupport);
  }
  return copySupport(stored);
}

export function writeSupportContent(input: SupportContent): SupportContent {
  const next: SupportContent = {
    phone: input.phone.trim(),
    items: input.items.map((item) => ({
      id: item.id || `faq-${Date.now()}`,
      question: item.question.trim(),
      answer: item.answer.trim(),
    })),
  };
  writeJson("supportContent", next);
  return copySupport(next);
}

import { readJson, writeJson } from "./store";
import { scenarioNow } from "./scenario";
import type { FeedbackCategory, FeedbackItem } from "@/types/models";

function seedCategories(): FeedbackCategory[] {
  return [
    { id: "problem", name: "مشکل", active: true },
    { id: "improvement", name: "بهبود", active: true },
    { id: "suggestion", name: "پیشنهاد", active: true },
    { id: "other", name: "سایر", active: true },
  ];
}

function seedItems(): FeedbackItem[] {
  const now = scenarioNow();
  const earlier = new Date(now.getTime() - 86_400_000).toISOString();
  return [
    { id: "feedback-seed-1", userId: "customer-ali", userName: "علی مشتری", userPhone: "09120000001", categoryId: "problem", description: "دکمهٔ لغو نوبت در صفحهٔ نوبت‌ها پیدا نیست.", status: "new", internalNote: "بررسی مسیر موبایل انجام شود.", createdAt: now.toISOString(), updatedAt: now.toISOString() },
    { id: "feedback-seed-2", userId: "customer-ali", userName: "علی مشتری", userPhone: "09120000001", categoryId: "suggestion", description: "افزودن فیلتر دسته‌بندی به صفحهٔ جستجو مفید است.", status: "reviewed", internalNote: "", createdAt: earlier, updatedAt: earlier },
    { id: "feedback-seed-3", userId: "customer-ali", userName: "علی مشتری", userPhone: "09120000001", categoryId: "improvement", description: "راهنما برای رزرو آنلاین کامل‌تر شود.", status: "done", internalNote: "", createdAt: earlier, updatedAt: earlier },
  ];
}

export function readFeedbackCategories(): FeedbackCategory[] {
  return readJson<FeedbackCategory[] | null>("feedbackCategories", null) ?? seedCategories();
}

export function writeFeedbackCategories(categories: FeedbackCategory[]): FeedbackCategory[] {
  writeJson("feedbackCategories", categories);
  return categories;
}

export function readFeedbackItems(): FeedbackItem[] {
  return readJson<FeedbackItem[] | null>("feedbackItems", null) ?? seedItems();
}

export function writeFeedbackItem(item: FeedbackItem): FeedbackItem[] {
  const current = readFeedbackItems();
  const next = current.some((existing) => existing.id === item.id)
    ? current.map((existing) => existing.id === item.id ? item : existing)
    : [item, ...current];
  writeJson("feedbackItems", next);
  return next;
}

import { IconArrowLeft, IconClock } from "@tabler/icons-react";
import { Navigate, useNavigate, useParams } from "react-router";
import { AdminButton, AdminPageHeader, AdminPanel } from "@/components/admin/AdminPrimitives";
import { AdminOverview } from "./AdminOverview";
import { AdminBusinesses } from "./AdminBusinesses";
import { AdminCategories } from "./AdminCategories";
import { AdminContent } from "./AdminContent";
import { AdminAppVersions } from "./AdminAppVersions";
import { AdminFeedback } from "./AdminFeedback";
import { AdminFeedbackCategories } from "./AdminFeedbackCategories";
import { AdminSupport } from "./AdminSupport";

const pages: Record<string, { title: string; description: string }> = {
  users: { title: "مدیریت کاربران", description: "مدیریت حساب‌ها، نقش‌ها و وضعیت کاربران در مرحله بعدی کامل می‌شود." },
  bookings: { title: "مدیریت نوبت‌ها", description: "جدول یکپارچه نوبت‌ها و جزئیات آنها در مرحله بعدی کامل می‌شود." },
  finance: { title: "امور مالی", description: "دفتر مالی، تسویه‌ها و گزارش‌های مالی در مرحله بعدی کامل می‌شود." },
  packages: { title: "پکیج‌ها", description: "تعریف پکیج‌ها و واگذاری آنها در مرحله بعدی کامل می‌شود." },
  campaigns: { title: "کمپین‌ها", description: "مدیریت کمپین‌های تخفیف در مرحله بعدی کامل می‌شود." },
  locations: { title: "مدیریت مناطق", description: "استان، شهر و محله‌ها در مرحله بعدی کامل می‌شود." },
  categories: { title: "دسته‌بندی‌ها", description: "مدیریت دسته‌بندی‌های نمایش در مرحله بعدی کامل می‌شود." },
  reviews: { title: "نظرات", description: "مدیریت و میانجیگری نظرات در مرحله بعدی کامل می‌شود." },
  notifications: { title: "اعلانی‌ها", description: "گزارش و وضعیت اعلانی‌ها در مرحله بعدی کامل می‌شود." },
  "home-banner": { title: "بنر صفحه اصلی", description: "مدیریت بنر و محتوای صفحه اصلی در مرحله بعدی کامل می‌شود." },
  settings: { title: "تنظیمات پلتفرم", description: "سیاست‌ها و تنظیمات عمومی در مرحله بعدی کامل می‌شود." },
  policy: { title: "تنظیمات پلتفرم", description: "سیاست‌ها و تنظیمات عمومی در مرحله بعدی کامل می‌شود." },
  admins: { title: "مدیران و دسترسی‌ها", description: "مدیریت مدیران و مجوزها در مرحله بعدی کامل می‌شود." },
  activity: { title: "گزارش فعالیت‌ها", description: "لاگ عملیات مدیران در مرحله بعدی کامل می‌شود." },
  audit: { title: "گزارش فعالیت‌ها", description: "لاگ عملیات مدیران در مرحله بعدی کامل می‌شود." },
};

function AdminPlaceholder({ section }: { section: string }) {
  const navigate = useNavigate();
  const page = pages[section] ?? pages.settings!;
  return <div className="flex flex-col gap-5"><AdminPageHeader breadcrumb={["پنل مدیریت", page.title]} title={page.title} description={page.description} actions={<AdminButton tone="soft" onClick={() => navigate("/admin")}><IconArrowLeft className="icon-sm" />بازگشت به داشبورد</AdminButton>} /><AdminPanel className="flex flex-col items-center gap-4 p-10 text-center"><span className="grid size-14 place-items-center rounded-xl bg-[var(--admin-soft)] text-[var(--admin-primary)]"><IconClock className="icon-xl" /></span><div><h2 className="text-base font-extrabold">این بخش در مرحله بعدی ساخته می‌شود</h2><p className="mt-2 max-w-md text-xs leading-6 text-[var(--admin-muted)]">ساختار مشترک، داده‌ها و سرویس‌های این صفحه از مرحله اول آماده هستند؛ برای جلوگیری از نمایش فرم‌های ناقص، فعلاً فقط نمای جایگزین نشان داده می‌شود.</p></div><AdminButton onClick={() => navigate("/admin/businesses")}>رفتن به مدیریت کسب‌وکارها</AdminButton></AdminPanel></div>;
}

export function AdminScreen({ section: fixedSection }: { section?: string } = {}) {
  const params = useParams();
  const section = fixedSection ?? params.section ?? "overview";
  if (section === "overview") return <AdminOverview />;
  if (section === "businesses") return <AdminBusinesses />;
  if (section === "categories") return <AdminCategories />;
  if (section === "content") return <AdminContent />;
  if (section === "app-versions") return <AdminAppVersions />;
  if (section === "feedback") return <AdminFeedback />;
  if (section === "feedback-categories") return <AdminFeedbackCategories />;
  if (section === "support") return <AdminSupport />;
  if (pages[section]) return <AdminPlaceholder section={section} />;
  return <Navigate to="/admin" replace />;
}

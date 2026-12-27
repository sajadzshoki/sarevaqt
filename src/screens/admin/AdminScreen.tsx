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
import { AdminUsers } from "./AdminUsers";
import { AdminBookings } from "./AdminBookings";
import { AdminFinance } from "./AdminFinance";
import { AdminSettings } from "./AdminPolicy";
import { AdminPackages } from "./AdminPackages";
import { AdminCampaigns } from "./AdminCampaigns";
import { AdminLocations } from "./AdminLocations";
import { AdminReviews } from "./AdminReviews";
import { AdminNotifications } from "./AdminNotifications";
import { AdminHomeBanner } from "./AdminHomeBanner";

const pages: Record<string, { title: string; description: string }> = {
  categories: { title: "دسته‌بندی‌ها", description: "مدیریت دسته‌بندی‌های نمایش در مرحله بعدی کامل می‌شود." },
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
  if (section === "users") return <AdminUsers />;
  if (section === "bookings") return <AdminBookings />;
  if (section === "finance") return <AdminFinance />;
  if (section === "settings" || section === "policy") return <AdminSettings />;
  if (section === "packages") return <AdminPackages />;
  if (section === "campaigns") return <AdminCampaigns />;
  if (section === "locations") return <AdminLocations />;
  if (section === "reviews") return <AdminReviews />;
  if (section === "notifications") return <AdminNotifications />;
  if (section === "home-banner") return <AdminHomeBanner />;
  if (pages[section]) return <AdminPlaceholder section={section} />;
  return <Navigate to="/admin" replace />;
}

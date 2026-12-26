import {
  IconAlertCircle,
  IconBan,
  IconBuildingStore,
  IconCalendarEvent,
  IconChevronLeft,
  IconClock,
  IconDownload,
  IconPercentage,
  IconUsers,
  IconWallet,
} from "@tabler/icons-react";
import { useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { bookingStatusLabel, bookingCustomerName } from "@/components/management/bookingPresentation";
import {
  AdminAvatar,
  AdminBadge,
  AdminButton,
  AdminDateRangePicker,
  AdminDonutChart,
  AdminPageHeader,
  AdminPanel,
  AdminStatCard,
  AdminTrendChart,
  type AdminTone,
} from "@/components/admin/AdminPrimitives";
import { DataTable, type AdminColumn } from "@/components/admin/DataTable";
import { AdminState } from "@/components/admin/AdminState";
import { useAdminData } from "@/composables/useAdminData";
import { formatJalaliDayMonth, formatNumber, formatTime } from "@/lib/format";
import {
  adminDayKey,
  adminRange,
  buildAdminReport,
  type AdminMetric,
} from "@/lib/adminReporting";
import { adminService } from "@/services";
import type { Booking, BookingStatus } from "@/types/models";

const statusOrder: BookingStatus[] = ["confirmed", "in_progress", "completed", "checkout", "cancelled", "no_show"];
const statusColors: Record<BookingStatus, string> = {
  confirmed: "var(--admin-primary)",
  in_progress: "var(--admin-orange)",
  completed: "var(--admin-green)",
  checkout: "var(--admin-blue)",
  cancelled: "var(--admin-red)",
  no_show: "var(--admin-muted)",
};
const statusTones: Record<BookingStatus, AdminTone> = {
  confirmed: "primary",
  in_progress: "warning",
  completed: "success",
  checkout: "info",
  cancelled: "danger",
  no_show: "neutral",
};

function dateFromParam(value: string | null, fallback: string): string {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : fallback;
}

function downloadReport(rows: { date: string; bookings: number; revenue: number; fee: number; businesses: number; users: number }[]) {
  const escape = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
  const csv = [["تاریخ", "نوبت‌ها", "درآمد", "کمیسیون", "کسب‌وکار فعال", "کاربران فعال"], ...rows.map((row) => [formatJalaliDayMonth(`${row.date}T12:00:00Z`), row.bookings, row.revenue, row.fee, row.businesses, row.users])]
    .map((row) => row.map(escape).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "overview-report.csv";
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AdminOverview() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const resource = useAdminData("overview", () => Promise.all([
    adminService.getBusinesses(),
    adminService.getUsers(),
    adminService.getBookings(),
    adminService.getFinance("all"),
  ]));
  const fallbackRange = useMemo(() => adminRange(30), []);
  const range = useMemo(() => ({
    from: dateFromParam(searchParams.get("from"), fallbackRange.from),
    to: dateFromParam(searchParams.get("to"), fallbackRange.to),
  }), [searchParams, fallbackRange]);
  const selectedMetric = (searchParams.get("metric") ?? "revenue") as AdminMetric;
  const metric = ["bookings", "revenue", "fee"].includes(selectedMetric) ? selectedMetric : "revenue";

  return <div className="flex flex-col gap-5"><AdminPageHeader breadcrumb={["پنل مدیریت", "داشبورد"]} title="داشبورد مدیریت" description="نمای یکپارچه عملکرد پلتفرم، نوبت‌ها و موارد نیازمند رسیدگی" actions={<><AdminDateRangePicker value={{ from: new Date(`${range.from}T12:00:00Z`), to: new Date(`${range.to}T12:00:00Z`) }} onChange={(next) => { const params = new URLSearchParams(searchParams); params.set("from", adminDayKey(next.from)); params.set("to", adminDayKey(next.to)); setSearchParams(params, { replace: true }); }} /><AdminButton onClick={() => resource.data && downloadReport(buildAdminReport({ bookings: resource.data[2], finance: resource.data[3].total, range, businesses: resource.data[0], users: resource.data[1] }).points)}><IconDownload className="icon-sm" />دریافت گزارش</AdminButton></>} />
    <AdminState resource={resource} isEmpty={([businesses, , bookings]) => businesses.length === 0 && bookings.length === 0}>
      {([businesses, users, bookings, finance]) => {
        const report = buildAdminReport({ bookings, finance: finance.total, range, businesses, users });
        const currentMetric = report.metrics[metric];
        const cards = [
          { id: "bookings" as const, label: "کل نوبت‌ها", icon: IconCalendarEvent, tone: "primary" as const, value: report.metrics.bookings.value, change: report.metrics.bookings.change, series: report.metrics.bookings.series, path: `/admin/bookings?from=${range.from}&to=${range.to}` },
          { id: "revenue" as const, label: "درآمد کل", icon: IconWallet, tone: "success" as const, value: report.metrics.revenue.value, change: report.metrics.revenue.change, series: report.metrics.revenue.series, path: `/admin/finance?from=${range.from}&to=${range.to}`, unit: "تومان" },
          { id: "fee" as const, label: "کمیسیون", icon: IconPercentage, tone: "warning" as const, value: report.metrics.fee.value, change: report.metrics.fee.change, series: report.metrics.fee.series, path: `/admin/finance?tab=ledger`, unit: "تومان" },
          { id: "businesses" as const, label: "کسب‌وکار فعال", icon: IconBuildingStore, tone: "info" as const, value: report.metrics.businesses.value, change: report.metrics.businesses.change, series: report.metrics.businesses.series, path: "/admin/businesses?status=approved" },
          { id: "users" as const, label: "کاربران فعال", icon: IconUsers, tone: "primary" as const, value: report.metrics.users.value, change: report.metrics.users.change, series: report.metrics.users.series, path: "/admin/users?status=active" },
        ];
        const labels = report.points.map((point, index) => index % Math.max(1, Math.floor(report.points.length / 6)) === 0 || index === report.points.length - 1 ? formatJalaliDayMonth(`${point.date}T12:00:00Z`) : "");
        const latestColumns: AdminColumn<Booking>[] = [
          { key: "customer", label: "مشتری", value: (booking) => bookingCustomerName(booking), render: (booking) => <div className="flex items-center gap-2"><AdminAvatar name={bookingCustomerName(booking)} id={booking.customerId} src={booking.customerAvatarUrl} className="size-8" /><div><p className="font-bold">{bookingCustomerName(booking)}</p><p className="mt-0.5 text-[0.625rem] text-[var(--admin-muted)]" dir="ltr">{booking.customerPhone ?? ""}</p></div></div> },
          { key: "business", label: "کسب‌وکار", value: (booking) => booking.businessName },
          { key: "service", label: "خدمت", value: (booking) => booking.serviceName, hideBelowXl: true },
          { key: "date", label: "تاریخ / زمان", value: (booking) => booking.startsAt, render: (booking) => <div><p>{formatJalaliDayMonth(booking.startsAt)}</p><p className="mt-0.5 text-[0.625rem] text-[var(--admin-muted)]">{formatTime(booking.startsAt)}</p></div> },
          { key: "status", label: "وضعیت", value: (booking) => booking.status, render: (booking) => <AdminBadge tone={statusTones[booking.status]} dot>{bookingStatusLabel(booking.status)}</AdminBadge> },
        ];
        const attention = [
          { label: "کسب‌وکارهای در انتظار تأیید", count: businesses.filter((business) => business.status === "pending").length, path: "/admin/businesses?status=pending", icon: IconClock, tone: "warning" as const },
          { label: "کسب‌وکارهای ردشده", count: businesses.filter((business) => business.status === "rejected").length, path: "/admin/businesses?status=rejected", icon: IconAlertCircle, tone: "danger" as const },
          { label: "کسب‌وکارهای تعلیق‌شده", count: businesses.filter((business) => business.status === "suspended").length, path: "/admin/businesses?status=suspended", icon: IconBan, tone: "neutral" as const },
        ];
        return <div className="flex flex-col gap-5">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">{cards.map((card) => <AdminStatCard key={card.id} icon={card.icon} label={card.label} value={card.value} unit={card.unit} change={card.change} series={card.series} tone={card.tone} onClick={() => navigate(card.path)} />)}</div>
          <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
            <AdminPanel className="p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-base font-extrabold">روند عملکرد</h2><p className="mt-1 text-[0.6875rem] text-[var(--admin-muted)]">مقایسه دوره جاری با دوره قبلی</p></div><div className="flex rounded-lg bg-[var(--admin-canvas)] p-1">{(["revenue", "bookings", "fee"] as AdminMetric[]).map((item) => <button key={item} type="button" onClick={() => { const params = new URLSearchParams(searchParams); params.set("metric", item); setSearchParams(params, { replace: true }); }} className={`min-h-8 rounded-md px-3 text-[0.6875rem] font-bold ${metric === item ? "bg-[var(--admin-paper)] text-[var(--admin-primary)] shadow-sm" : "text-[var(--admin-muted)]"}`}>{item === "revenue" ? "درآمد" : item === "bookings" ? "نوبت‌ها" : "کمیسیون"}</button>)}</div></div><div className="mt-5"><AdminTrendChart current={currentMetric.series} previous={currentMetric.previousSeries} labels={labels} monetary={metric !== "bookings"} /></div></AdminPanel>
            <AdminPanel className="p-5"><div className="mb-5"><h2 className="text-base font-extrabold">وضعیت نوبت‌ها</h2><p className="mt-1 text-[0.6875rem] text-[var(--admin-muted)]">توزیع نوبت‌های دوره انتخابی</p></div><AdminDonutChart total={report.currentBookings.length} parts={statusOrder.map((status) => ({ label: bookingStatusLabel(status), value: report.statusCounts[status], color: statusColors[status] }))} /></AdminPanel>
          </div>
          <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
            <AdminPanel className="overflow-hidden"><div className="flex items-center justify-between border-b border-[var(--admin-line)] p-5"><div><h2 className="text-base font-extrabold">آخرین نوبت‌ها</h2><p className="mt-1 text-[0.6875rem] text-[var(--admin-muted)]"> جدیدترین رزروهای ثبت‌شده</p></div><AdminButton tone="ghost" size="sm" onClick={() => navigate(`/admin/bookings?from=${range.from}&to=${range.to}`)}>مشاهده همه<IconChevronLeft className="icon-sm" /></AdminButton></div><DataTable title="آخرین نوبت‌ها" rows={[...report.currentBookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5)} columns={latestColumns} compact onOpen={(booking) => navigate(`/admin/bookings?detail=${booking.id}`)} /></AdminPanel>
            <AdminPanel className="p-5"><div className="mb-3"><h2 className="text-base font-extrabold">نیازمند رسیدگی</h2><p className="mt-1 text-[0.6875rem] text-[var(--admin-muted)]">وضعیت‌هایی که نیاز به اقدام مدیر دارند</p></div><ul className="divide-y divide-[var(--admin-line)]">{attention.map((item) => { const Glyph = item.icon; return <li key={item.label}><button type="button" onClick={() => navigate(item.path)} className="flex min-h-16 w-full items-center gap-3 text-start hover:text-[var(--admin-primary)]"><span className={`grid size-9 shrink-0 place-items-center rounded-lg ${item.tone === "danger" ? "bg-[var(--color-danger-bg)] text-[var(--admin-red)]" : item.tone === "warning" ? "bg-[color-mix(in_srgb,var(--admin-orange)_14%,var(--admin-paper))] text-[var(--admin-orange)]" : "bg-[var(--admin-soft)] text-[var(--admin-muted)]"}`}><Glyph className="icon-md" /></span><span className="flex-1 text-xs font-bold">{item.label}</span><span className="text-sm font-extrabold">{formatNumber(item.count)}</span><IconChevronLeft className="icon-sm text-[var(--admin-muted)]" /></button></li>; })}</ul></AdminPanel>
          </div>
        </div>;
      }}
    </AdminState>
  </div>;
}

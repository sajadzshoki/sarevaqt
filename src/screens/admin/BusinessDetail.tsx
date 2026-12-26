import { IconEdit, IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import { bookingStatusLabel } from "@/components/management/bookingPresentation";
import {
  AdminAvatar,
  AdminBadge,
  AdminButton,
  AdminPanel,
  AdminState,
  AdminTabs,
  type AdminTone,
} from "@/components/admin/AdminPrimitives";
import { DataTable, type AdminColumn } from "@/components/admin/DataTable";
import {
  AdminFormDrawer,
  AdminSearchableSelect,
} from "@/components/admin/AdminFormDrawer";
import { ScheduleFormDrawer, ServiceFormDrawer, StaffFormDrawer } from "./BusinessForms";
import { useAdminData } from "@/composables/useAdminData";
import { formatDecimal, formatJalaliDate, formatNumber, formatTime } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { packageService, reviewService } from "@/services";
import type { AdminFinanceRow } from "@/services/types";
import type { AdminUser, Booking, BusinessDetail, BusinessPackage, BusinessReview, LedgerEntry, ScheduleRule, Service, Staff } from "@/types/models";

const businessStatusTone: Record<NonNullable<BusinessDetail["status"]>, AdminTone> = { pending: "warning", approved: "success", rejected: "danger", suspended: "neutral" };
const businessStatusLabel: Record<NonNullable<BusinessDetail["status"]>, string> = { pending: "در انتظار تأیید", approved: "تأیید شده", rejected: "رد شده", suspended: "تعلیق شده" };

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="grid gap-1 border-b border-[var(--admin-line)] py-3 last:border-0 sm:grid-cols-[10rem_1fr] sm:gap-4"><dt className="text-xs text-[var(--admin-muted)]">{label}</dt><dd className="text-xs font-semibold leading-6">{children || "—"}</dd></div>;
}

function PackageAssignDrawer({ business, open, onOpenChange, onSaved }: { business: BusinessDetail; open: boolean; onOpenChange: (open: boolean) => void; onSaved: () => void }) {
  const definitions = useAdminData(`package-definitions-${business.id}`, () => packageService.list());
  return <AdminFormDrawer<{ packageId: string }> open={open} onOpenChange={onOpenChange} title="واگذاری پکیج" description="پکیج فعال را برای این کسب‌وکار ثبت کنید." initialValues={{ packageId: "" }} validate={(values) => !values.packageId ? { packageId: "پکیج را انتخاب کنید." } : {}} onSubmit={async (values) => { await packageService.assign({ businessId: business.id, packageId: values.packageId }); onSaved(); }}>{(values, patch, errors) => <AdminSearchableSelect label="پکیج" value={values.packageId || null} options={(definitions.data ?? []).filter((item) => item.active).map((item) => ({ value: item.id, label: `${item.name} · ${formatNumber(item.price)} تومان` }))} onChange={(packageId) => patch({ packageId })} error={errors.packageId} />}</AdminFormDrawer>;
}

export function BusinessDetailView({ business, users, bookings, financeRow, onEdit, onChanged }: {
  business: BusinessDetail;
  users: AdminUser[];
  bookings: Booking[];
  financeRow?: AdminFinanceRow;
  onEdit: (business: BusinessDetail) => void;
  onChanged: () => void | Promise<void>;
}) {
  const [tab, setTab] = useState("info");
  const [serviceForm, setServiceForm] = useState<{ open: boolean; service?: Service }>({ open: false });
  const [staffForm, setStaffForm] = useState<{ open: boolean; staff?: Staff }>({ open: false });
  const [scheduleForm, setScheduleForm] = useState<{ open: boolean; rule?: ScheduleRule }>({ open: false });
  const [packageOpen, setPackageOpen] = useState(false);
  const packages = useAdminData(`business-packages-${business.id}`, () => packageService.getAssignments(business.id));
  const reviews = useAdminData(`business-reviews-${business.id}`, () => reviewService.listForBusiness(business.id));
  const owner = users.find((user) => user.id === business.ownerId);
  const businessBookings = bookings.filter((booking) => booking.businessId === business.id);
  const status = business.status ?? "approved";
  const tabs = [
    { id: "info", label: "اطلاعات" },
    { id: "services", label: "خدمات", count: business.services.length },
    { id: "staff", label: "همکاران", count: business.staff?.length ?? 0 },
    { id: "schedule", label: "برنامه کاری", count: business.scheduleRules?.length ?? 0 },
    { id: "bookings", label: "نوبت‌ها", count: businessBookings.length },
    { id: "finance", label: "مالی" },
    { id: "package", label: "پکیج" },
    { id: "reviews", label: "نظرات", count: business.reviewCount },
  ];
  const serviceColumns: AdminColumn<Service>[] = [
    { key: "name", label: "خدمت", value: (service) => service.name, render: (service) => <div className="flex items-center gap-2">{service.imageUrl ? <img src={mediaUrl(service.imageUrl)} alt="" className="size-9 rounded-lg object-cover" /> : <span className="grid size-9 place-items-center rounded-lg bg-[var(--admin-soft)] text-[var(--admin-primary)]"><IconPlus className="icon-sm" /></span>}<b>{service.name}</b></div> },
    { key: "duration", label: "مدت", value: (service) => service.durationMinutes ?? 0, render: (service) => formatNumber(service.durationMinutes ?? 0) + " دقیقه" },
    { key: "price", label: "قیمت", value: (service) => service.price ?? 0, render: (service) => formatNumber(service.price ?? 0) + " تومان" },
    { key: "payment", label: "پرداخت", value: (service) => service.paymentMode ?? "none", render: (service) => service.paymentMode === "deposit" ? <AdminBadge tone="info">بیعانه {service.depositKind === "percent" ? `${formatNumber(service.depositValue ?? 0)}٪` : `${formatNumber(service.depositValue ?? 0)} تومان`}</AdminBadge> : <AdminBadge>بدون پرداخت آنلاین</AdminBadge> },
    { key: "active", label: "وضعیت", value: (service) => String(service.active !== false), render: (service) => <AdminBadge tone={service.active !== false ? "success" : "neutral"} dot>{service.active !== false ? "فعال" : "غیرفعال"}</AdminBadge> },
  ];
  const bookingColumns: AdminColumn<Booking>[] = [
    { key: "customer", label: "مشتری", value: (booking) => booking.customerName ?? booking.customerId, render: (booking) => <div className="flex items-center gap-2"><AdminAvatar name={booking.customerName ?? booking.customerId} id={booking.customerId} src={booking.customerAvatarUrl} className="size-8" /><span>{booking.customerName ?? booking.customerId}</span></div> },
    { key: "service", label: "خدمت", value: (booking) => booking.serviceName },
    { key: "date", label: "تاریخ", value: (booking) => booking.startsAt, render: (booking) => <div>{formatJalaliDate(booking.startsAt)}<p className="text-[0.625rem] text-[var(--admin-muted)]">{formatTime(booking.startsAt)}</p></div> },
    { key: "deposit", label: "بیعانه", value: (booking) => booking.depositAmount, render: (booking) => formatNumber(booking.depositAmount) + " تومان" },
    { key: "status", label: "وضعیت", value: (booking) => booking.status, render: (booking) => <AdminBadge tone={booking.status === "cancelled" || booking.status === "no_show" ? "danger" : booking.status === "completed" ? "success" : "info"}>{bookingStatusLabel(booking.status)}</AdminBadge> },
  ];
  const ledgerColumns: AdminColumn<LedgerEntry>[] = [
    { key: "type", label: "رویداد", value: (entry) => entry.type },
    { key: "amount", label: "مبلغ", value: (entry) => entry.amount, render: (entry) => <span className={entry.amount >= 0 ? "text-[var(--admin-green)]" : "text-[var(--admin-red)]"}>{formatNumber(entry.amount)} تومان</span> },
    { key: "status", label: "وضعیت", value: (entry) => entry.status, render: (entry) => <AdminBadge tone={entry.status === "settled" ? "success" : "warning"}>{entry.status === "settled" ? "قطعی" : "در انتظار"}</AdminBadge> },
    { key: "date", label: "تاریخ", value: (entry) => entry.createdAt, render: (entry) => formatJalaliDate(entry.createdAt) },
  ];
  return <div className="flex flex-col gap-5">
    <div className="flex flex-col gap-4 rounded-xl bg-[var(--admin-soft)] p-4 sm:flex-row sm:items-center"><img src={mediaUrl(business.gallery.coverUrl)} alt="" className="h-20 w-24 rounded-xl object-cover" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-extrabold">{business.name}</h2><AdminBadge tone={businessStatusTone[status]} dot>{businessStatusLabel[status]}</AdminBadge></div><p className="mt-1 text-xs text-[var(--admin-muted)]">{business.category} · {owner?.name ?? business.ownerId}</p></div><AdminButton tone="soft" size="sm" onClick={() => onEdit(business)}><IconEdit className="icon-sm" />ویرایش کامل</AdminButton></div>
    {status === "rejected" && business.rejectionReason ? <div role="alert" className="rounded-lg border border-[var(--admin-red)] bg-[var(--color-danger-bg)] p-3 text-xs text-[var(--admin-red)]"><b>دلیل رد:</b> {business.rejectionReason}</div> : null}
    <AdminTabs label="بخش‌های کسب‌وکار" items={tabs} value={tab} onChange={setTab} />
    {tab === "info" ? <AdminPanel className="p-4"><dl><InfoRow label="صاحب کسب‌وکار">{owner ? <span className="flex items-center gap-2"><AdminAvatar name={owner.name} id={owner.id} className="size-7" />{owner.name} · <span dir="ltr">{owner.phone}</span></span> : business.ownerId}</InfoRow><InfoRow label="دسته‌بندی">{business.category}</InfoRow><InfoRow label="موقعیت">{business.address}</InfoRow><InfoRow label="تلفن">{business.phone ? <span dir="ltr">{business.phone}</span> : "—"}</InfoRow><InfoRow label="وضعیت">{businessStatusLabel[status]}{business.rejectionReason ? ` · ${business.rejectionReason}` : ""}</InfoRow><InfoRow label="تاریخ ایجاد">{business.createdAt ? formatJalaliDate(business.createdAt) : "—"}</InfoRow><InfoRow label="کمیسیون">{business.commissionRateOverride == null ? "پیش‌فرض پلتفرم" : `${formatNumber(business.commissionRateOverride)}٪`}</InfoRow><InfoRow label="قوانین لغو">{business.cancellationPolicy ? `رایگان ${formatNumber(business.cancellationPolicy.freeWindowHours)} ساعت · بازپرداخت ${formatNumber(business.cancellationPolicy.depositRefundPercent)}٪` : "پیش‌فرض پلتفرم"}</InfoRow><InfoRow label="گالری">{business.gallery.images?.length ?? 0} تصویر</InfoRow><InfoRow label="مدارک ثبت">{business.documents?.length ? <ul className="flex flex-col gap-1">{business.documents.map((document) => <li key={document.id}><a href={document.dataUrl} download={document.name} className="text-[var(--admin-primary)] underline">{document.name}</a> · {document.kind === "license" ? "مجوز" : "سایر مدارک"}</li>)}</ul> : "—"}</InfoRow></dl></AdminPanel> : null}
    {tab === "services" ? <div className="flex flex-col gap-3"><div className="flex justify-end"><AdminButton size="sm" onClick={() => setServiceForm({ open: true })}><IconPlus className="icon-sm" />افزودن خدمت</AdminButton></div><DataTable prefix="sub_services_" title="خدمات کسب‌وکار" rows={business.services} columns={serviceColumns} pageSize={5} actions={(service) => [{ label: "ویرایش خدمت", run: () => setServiceForm({ open: true, service }) }]} /></div> : null}
    {tab === "staff" ? <div className="flex flex-col gap-3"><div className="flex justify-end"><AdminButton size="sm" onClick={() => setStaffForm({ open: true })}><IconPlus className="icon-sm" />افزودن همکار</AdminButton></div><DataTable prefix="sub_staff_" title="همکاران" rows={business.staff ?? []} columns={[
      { key: "name", label: "همکار", value: (staff) => staff.name, render: (staff) => <div className="flex items-center gap-2"><AdminAvatar name={staff.name} id={staff.userId} /><div><b>{staff.name}</b><p className="text-[0.625rem] text-[var(--admin-muted)]">{users.find((user) => user.id === staff.userId)?.phone ?? staff.userId}</p></div></div> },
      { key: "services", label: "خدمات", value: (staff) => staff.serviceIds?.length ?? 0, render: (staff) => formatNumber(staff.serviceIds?.length ?? business.services.length) + " خدمت" },
      { key: "active", label: "وضعیت", value: (staff) => String(staff.active), render: (staff) => <AdminBadge tone={staff.active ? "success" : "neutral"} dot>{staff.active ? "فعال" : "غیرفعال"}</AdminBadge> },
    ]} actions={(staff) => [{ label: "ویرایش همکار", run: () => setStaffForm({ open: true, staff }) }]} /></div> : null}
    {tab === "schedule" ? <div className="flex flex-col gap-3"><div className="flex justify-end"><AdminButton size="sm" onClick={() => setScheduleForm({ open: true })}><IconPlus className="icon-sm" />افزودن برنامه</AdminButton></div><DataTable prefix="sub_schedule_" title="برنامه کاری" rows={business.scheduleRules ?? []} columns={[
      { key: "weekday", label: "روز", value: (rule) => rule.weekday, render: (rule) => ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"][rule.weekday] },
      { key: "time", label: "ساعت کاری", value: (rule) => rule.startMinute, render: (rule) => `${String(Math.floor(rule.startMinute / 60)).padStart(2, "0")}:${String(rule.startMinute % 60).padStart(2, "0")} – ${String(Math.floor(rule.endMinute / 60)).padStart(2, "0")}:${String(rule.endMinute % 60).padStart(2, "0")}` },
      { key: "staff", label: "همکار", value: (rule) => rule.staffId ?? "همه", render: (rule) => business.staff?.find((staff) => staff.id === rule.staffId)?.name ?? "همه همکاران" },
      { key: "active", label: "وضعیت", value: (rule) => String(rule.active), render: (rule) => <AdminBadge tone={rule.active ? "success" : "neutral"}>{rule.active ? "فعال" : "غیرفعال"}</AdminBadge> },
    ]} actions={(rule) => [{ label: "ویرایش برنامه", run: () => setScheduleForm({ open: true, rule }) }]} /></div> : null}
    {tab === "bookings" ? <DataTable prefix="sub_bookings_" title="نوبت‌های کسب‌وکار" rows={businessBookings} columns={bookingColumns} pageSize={5} /> : null}
    {tab === "finance" ? <div className="flex flex-col gap-4"><div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[
      ["درآمد آنلاین", financeRow?.finance.onlinePayments ?? 0], ["کمیسیون خالص", financeRow?.finance.commission ?? 0], ["بازپرداخت", financeRow?.finance.refunds ?? 0], ["سهم کسب‌وکار", financeRow?.finance.businessShare ?? 0],
    ].map(([label, value]) => <div key={String(label)} className="rounded-xl bg-[var(--admin-soft)] p-3"><p className="text-[0.625rem] text-[var(--admin-muted)]">{label}</p><p className="mt-2 text-sm font-extrabold">{formatNumber(Number(value))} <span className="text-[0.625rem] font-normal">تومان</span></p></div>)}</div><DataTable prefix="sub_finance_" title="دفتر مالی کسب‌وکار" rows={financeRow?.finance.entries ?? []} columns={ledgerColumns} pageSize={5} /></div> : null}
    {tab === "package" ? <div className="flex flex-col gap-3"><div className="flex justify-end"><AdminButton size="sm" onClick={() => setPackageOpen(true)}>واگذاری پکیج</AdminButton></div><AdminState loading={packages.loading} error={packages.error} onRetry={packages.reload} empty={!packages.loading && !packages.error && (packages.data?.length ?? 0) === 0}><div className="grid gap-3">{(packages.data ?? []).map((assignment: BusinessPackage) => <AdminPanel key={assignment.id} className="flex flex-wrap items-center gap-3 p-4"><div className="min-w-0 flex-1"><p className="text-sm font-bold">{assignment.packageName ?? assignment.packageId}</p><p className="mt-1 text-xs text-[var(--admin-muted)]">انقضا: {formatJalaliDate(assignment.expiresAt)}</p></div><AdminBadge tone={assignment.status === "active" ? "success" : "neutral"}>{assignment.status === "active" ? "فعال" : "منقضی"}</AdminBadge><span className="text-xs">{formatNumber(assignment.packagePrice ?? 0)} تومان</span></AdminPanel>)}</div></AdminState></div> : null}
    {tab === "reviews" ? <AdminState loading={reviews.loading} error={reviews.error} onRetry={reviews.reload} empty={!reviews.loading && !reviews.error && (reviews.data?.length ?? 0) === 0}><div className="grid gap-3">{(reviews.data ?? []).map((review: BusinessReview) => <AdminPanel key={review.id} className="p-4"><div className="flex items-start gap-3"><AdminAvatar name={review.customerName} id={review.customerId} src={review.customerAvatarUrl} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><b className="text-xs">{review.customerName}</b><span className="text-xs text-[var(--admin-orange)]">★ {formatDecimal(review.rating)}</span></div><p className="mt-2 text-xs leading-6 text-[var(--admin-muted)]">{review.text}</p><p className="mt-2 text-[0.625rem] text-[var(--admin-muted)]">{formatJalaliDate(review.createdAt)}</p></div></div></AdminPanel>)}</div></AdminState> : null}
    <ServiceFormDrawer open={serviceForm.open} onOpenChange={(open) => setServiceForm({ open })} business={business} service={serviceForm.service} onSaved={onChanged} />
    <StaffFormDrawer open={staffForm.open} onOpenChange={(open) => setStaffForm({ open })} business={business} staff={staffForm.staff} onSaved={onChanged} />
    <ScheduleFormDrawer open={scheduleForm.open} onOpenChange={(open) => setScheduleForm({ open })} business={business} rule={scheduleForm.rule} onSaved={onChanged} />
    <PackageAssignDrawer business={business} open={packageOpen} onOpenChange={setPackageOpen} onSaved={() => { void onChanged(); setPackageOpen(false); }} />
  </div>;
}

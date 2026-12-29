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
import { t, type MessageKey } from "@/i18n";
import type { AdminFinanceRow } from "@/services/types";
import type { AdminUser, Booking, BusinessDetail, BusinessPackage, BusinessReview, LedgerEntry, ScheduleRule, Service, Staff } from "@/types/models";

const businessStatusTone: Record<NonNullable<BusinessDetail["status"]>, AdminTone> = { pending: "warning", approved: "success", rejected: "danger", suspended: "neutral" };
const businessStatusLabel: Record<NonNullable<BusinessDetail["status"]>, MessageKey> = { pending: "admin.businesses.statusPending", approved: "admin.businesses.statusApproved", rejected: "admin.businesses.statusRejected", suspended: "admin.businesses.statusSuspended" };
const weekdayLabels: MessageKey[] = ["admin.weekdays.sat", "admin.weekdays.sun", "admin.weekdays.mon", "admin.weekdays.tue", "admin.weekdays.wed", "admin.weekdays.thu", "admin.weekdays.fri"];

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="grid gap-1 border-b border-admin-line py-3 last:border-0 sm:admin-form-grid sm:gap-4"><dt className="text-xs text-admin-muted">{label}</dt><dd className="text-xs font-semibold leading-6">{children || "—"}</dd></div>;
}

function PackageAssignDrawer({ business, open, onOpenChange, onSaved }: { business: BusinessDetail; open: boolean; onOpenChange: (open: boolean) => void; onSaved: () => void }) {
  const definitions = useAdminData(`package-definitions-${business.id}`, () => packageService.list());
  return <AdminFormDrawer<{ packageId: string }> open={open} onOpenChange={onOpenChange} title={t("admin.businessDetail.assignPackageTitle")} description={t("admin.businessDetail.assignPackageDescription")} initialValues={{ packageId: "" }} validate={(values) => !values.packageId ? { packageId: t("admin.businessDetail.selectPackageRequired") } : {}} onSubmit={async (values) => { await packageService.assign({ businessId: business.id, packageId: values.packageId }); onSaved(); }}>{(values, patch, errors) => <AdminSearchableSelect label={t("admin.businessDetail.package")} value={values.packageId || null} options={(definitions.data ?? []).filter((item) => item.active).map((item) => ({ value: item.id, label: `${item.name} · ${formatNumber(item.price)} ${t("common.currency")}` }))} onChange={(packageId) => patch({ packageId })} error={errors.packageId} />}</AdminFormDrawer>;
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
    { id: "info", label: t("admin.businessDetail.tabInfo") },
    { id: "services", label: t("admin.businessDetail.tabServices"), count: business.services.length },
    { id: "staff", label: t("admin.businessDetail.tabStaff"), count: business.staff?.length ?? 0 },
    { id: "schedule", label: t("admin.businessDetail.tabSchedule"), count: business.scheduleRules?.length ?? 0 },
    { id: "bookings", label: t("admin.overview.bookings"), count: businessBookings.length },
    { id: "finance", label: t("admin.businessDetail.tabFinance") },
    { id: "package", label: t("admin.businessDetail.package") },
    { id: "reviews", label: t("admin.businessDetail.tabReviews"), count: business.reviewCount },
  ];
  const serviceColumns: AdminColumn<Service>[] = [
    { key: "name", label: t("admin.bookings.service"), value: (service) => service.name, render: (service) => <div className="flex items-center gap-2">{service.imageUrl ? <img src={mediaUrl(service.imageUrl)} alt="" className="size-9 rounded-lg object-cover" /> : <span className="grid size-9 place-items-center rounded-lg bg-admin-soft text-admin-primary"><IconPlus className="icon-sm" /></span>}<b>{service.name}</b></div> },
    { key: "duration", label: t("admin.businessDetail.durationLabel"), value: (service) => service.durationMinutes ?? 0, render: (service) => t("admin.bookings.durationMinutes", { minutes: formatNumber(service.durationMinutes ?? 0) }) },
    { key: "price", label: t("admin.businessDetail.priceLabel"), value: (service) => service.price ?? 0, render: (service) => `${formatNumber(service.price ?? 0)} ${t("common.currency")}` },
    { key: "payment", label: t("admin.businessDetail.paymentLabel"), value: (service) => service.paymentMode ?? "none", render: (service) => service.paymentMode === "deposit" ? <AdminBadge tone="info">{t("admin.businessDetail.depositBadge", { value: service.depositKind === "percent" ? `${formatNumber(service.depositValue ?? 0)}${t("common.percentMark")}` : `${formatNumber(service.depositValue ?? 0)} ${t("common.currency")}` })}</AdminBadge> : <AdminBadge>{t("admin.businessDetail.noOnlinePayment")}</AdminBadge> },
    { key: "active", label: t("admin.common.status"), value: (service) => String(service.active !== false), render: (service) => <AdminBadge tone={service.active !== false ? "success" : "neutral"} dot>{service.active !== false ? t("admin.common.active") : t("admin.common.inactive")}</AdminBadge> },
  ];
  const bookingColumns: AdminColumn<Booking>[] = [
    { key: "customer", label: t("admin.bookings.customer"), value: (booking) => booking.customerName ?? booking.customerId, render: (booking) => <div className="flex items-center gap-2"><AdminAvatar name={booking.customerName ?? booking.customerId} id={booking.customerId} src={booking.customerAvatarUrl} className="size-8" /><span>{booking.customerName ?? booking.customerId}</span></div> },
    { key: "service", label: t("admin.bookings.service"), value: (booking) => booking.serviceName },
    { key: "date", label: t("admin.overview.csvDate"), value: (booking) => booking.startsAt, render: (booking) => <div>{formatJalaliDate(booking.startsAt)}<p className="text-micro text-admin-muted">{formatTime(booking.startsAt)}</p></div> },
    { key: "deposit", label: t("admin.businessDetail.depositLabel"), value: (booking) => booking.depositAmount, render: (booking) => `${formatNumber(booking.depositAmount)} ${t("common.currency")}` },
    { key: "status", label: t("admin.common.status"), value: (booking) => booking.status, render: (booking) => <AdminBadge tone={booking.status === "cancelled" || booking.status === "no_show" ? "danger" : booking.status === "completed" ? "success" : "info"}>{bookingStatusLabel(booking.status)}</AdminBadge> },
  ];
  const ledgerColumns: AdminColumn<LedgerEntry>[] = [
    { key: "type", label: t("admin.businessDetail.eventLabel"), value: (entry) => entry.type },
    { key: "amount", label: t("admin.common.amount"), value: (entry) => entry.amount, render: (entry) => <span className={entry.amount >= 0 ? "text-admin-green" : "text-admin-red"}>{formatNumber(entry.amount)} {t("common.currency")}</span> },
    { key: "status", label: t("admin.common.status"), value: (entry) => entry.status, render: (entry) => <AdminBadge tone={entry.status === "settled" ? "success" : "warning"}>{entry.status === "settled" ? t("admin.businessDetail.settledLabel") : t("admin.businessDetail.pendingSettlementLabel")}</AdminBadge> },
    { key: "date", label: t("admin.overview.csvDate"), value: (entry) => entry.createdAt, render: (entry) => formatJalaliDate(entry.createdAt) },
  ];
  return <div className="flex flex-col gap-5">
    <div className="flex flex-col gap-4 rounded-xl bg-admin-soft p-4 sm:flex-row sm:items-center"><img src={mediaUrl(business.gallery.coverUrl)} alt="" className="h-20 w-24 rounded-xl object-cover" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-extrabold">{business.name}</h2><AdminBadge tone={businessStatusTone[status]} dot>{t(businessStatusLabel[status])}</AdminBadge></div><p className="mt-1 text-xs text-admin-muted">{business.category} · {owner?.name ?? business.ownerId}</p></div><AdminButton tone="soft" size="sm" onClick={() => onEdit(business)}><IconEdit className="icon-sm" />{t("admin.businesses.editFull")}</AdminButton></div>
    {status === "rejected" && business.rejectionReason ? <div role="alert" className="rounded-lg border border-admin-red bg-danger-bg p-3 text-xs text-admin-red"><b>{t("admin.businessDetail.rejectionReasonPrefix")}</b> {business.rejectionReason}</div> : null}
    <AdminTabs label={t("admin.businessDetail.sectionsLabel")} items={tabs} value={tab} onChange={setTab} />
    {tab === "info" ? <AdminPanel className="p-4"><dl><InfoRow label={t("admin.businessDetail.ownerLabel")}>{owner ? <span className="flex items-center gap-2"><AdminAvatar name={owner.name} id={owner.id} className="size-7" />{owner.name} · <span dir="ltr">{owner.phone}</span></span> : business.ownerId}</InfoRow><InfoRow label={t("admin.businesses.category")}>{business.category}</InfoRow><InfoRow label={t("admin.businesses.locationShort")}>{business.address}</InfoRow><InfoRow label={t("admin.common.phoneShort")}>{business.phone ? <span dir="ltr">{business.phone}</span> : "—"}</InfoRow><InfoRow label={t("admin.common.status")}>{t(businessStatusLabel[status])}{business.rejectionReason ? ` · ${business.rejectionReason}` : ""}</InfoRow><InfoRow label={t("admin.businessDetail.createdAtLabel")}>{business.createdAt ? formatJalaliDate(business.createdAt) : "—"}</InfoRow><InfoRow label={t("admin.common.commission")}>{business.commissionRateOverride == null ? t("admin.businessDetail.platformDefault") : `${formatNumber(business.commissionRateOverride)}${t("common.percentMark")}`}</InfoRow><InfoRow label={t("admin.businessDetail.cancellationRulesLabel")}>{business.cancellationPolicy ? t("admin.businessDetail.cancellationSummary", { hours: formatNumber(business.cancellationPolicy.freeWindowHours), percent: formatNumber(business.cancellationPolicy.depositRefundPercent) }) : t("admin.businessDetail.platformDefault")}</InfoRow><InfoRow label={t("admin.businessDetail.galleryLabel")}>{t("admin.businessDetail.imagesCount", { count: business.gallery.images?.length ?? 0 })}</InfoRow><InfoRow label={t("admin.businessDetail.documentsLabel")}>{business.documents?.length ? <ul className="flex flex-col gap-1">{business.documents.map((document) => <li key={document.id}><a href={document.dataUrl} download={document.name} className="text-admin-primary underline">{document.name}</a> · {document.kind === "license" ? t("admin.businessDetail.licenseDocument") : t("admin.businessDetail.otherDocuments")}</li>)}</ul> : "—"}</InfoRow></dl></AdminPanel> : null}
    {tab === "services" ? <div className="flex flex-col gap-3"><div className="flex justify-end"><AdminButton size="sm" onClick={() => setServiceForm({ open: true })}><IconPlus className="icon-sm" />{t("admin.businessDetail.addService")}</AdminButton></div><DataTable prefix="sub_services_" title={t("admin.businessDetail.businessServicesTitle")} rows={business.services} columns={serviceColumns} pageSize={5} actions={(service) => [{ label: t("admin.businessDetail.editService"), run: () => setServiceForm({ open: true, service }) }]} /></div> : null}
    {tab === "staff" ? <div className="flex flex-col gap-3"><div className="flex justify-end"><AdminButton size="sm" onClick={() => setStaffForm({ open: true })}><IconPlus className="icon-sm" />{t("admin.businessDetail.addStaff")}</AdminButton></div><DataTable prefix="sub_staff_" title={t("admin.businessDetail.tabStaff")} rows={business.staff ?? []} columns={[
      { key: "name", label: t("admin.businessDetail.staffColumn"), value: (staff) => staff.name, render: (staff) => <div className="flex items-center gap-2"><AdminAvatar name={staff.name} id={staff.userId} /><div><b>{staff.name}</b><p className="text-micro text-admin-muted">{users.find((user) => user.id === staff.userId)?.phone ?? staff.userId}</p></div></div> },
      { key: "services", label: t("admin.businessDetail.tabServices"), value: (staff) => staff.serviceIds?.length ?? 0, render: (staff) => t("admin.businessDetail.servicesCount", { count: formatNumber(staff.serviceIds?.length ?? business.services.length) }) },
      { key: "active", label: t("admin.common.status"), value: (staff) => String(staff.active), render: (staff) => <AdminBadge tone={staff.active ? "success" : "neutral"} dot>{staff.active ? t("admin.common.active") : t("admin.common.inactive")}</AdminBadge> },
    ]} actions={(staff) => [{ label: t("admin.businessDetail.editStaff"), run: () => setStaffForm({ open: true, staff }) }]} /></div> : null}
    {tab === "schedule" ? <div className="flex flex-col gap-3"><div className="flex justify-end"><AdminButton size="sm" onClick={() => setScheduleForm({ open: true })}><IconPlus className="icon-sm" />{t("admin.businessDetail.addSchedule")}</AdminButton></div><DataTable prefix="sub_schedule_" title={t("admin.businessDetail.tabSchedule")} rows={business.scheduleRules ?? []} columns={[
      { key: "weekday", label: t("admin.businessDetail.weekdayLabel"), value: (rule) => rule.weekday, render: (rule) => t(weekdayLabels[rule.weekday]) },
      { key: "time", label: t("admin.businessDetail.workHoursLabel"), value: (rule) => rule.startMinute, render: (rule) => `${String(Math.floor(rule.startMinute / 60)).padStart(2, "0")}:${String(rule.startMinute % 60).padStart(2, "0")} – ${String(Math.floor(rule.endMinute / 60)).padStart(2, "0")}:${String(rule.endMinute % 60).padStart(2, "0")}` },
      { key: "staff", label: t("admin.businessDetail.staffColumn"), value: (rule) => rule.staffId ?? t("admin.businessDetail.allStaff"), render: (rule) => business.staff?.find((staff) => staff.id === rule.staffId)?.name ?? t("admin.businessDetail.allStaffLabel") },
      { key: "active", label: t("admin.common.status"), value: (rule) => String(rule.active), render: (rule) => <AdminBadge tone={rule.active ? "success" : "neutral"}>{rule.active ? t("admin.common.active") : t("admin.common.inactive")}</AdminBadge> },
    ]} actions={(rule) => [{ label: t("admin.businessDetail.editSchedule"), run: () => setScheduleForm({ open: true, rule }) }]} /></div> : null}
    {tab === "bookings" ? <DataTable prefix="sub_bookings_" title={t("admin.businessDetail.businessBookingsTitle")} rows={businessBookings} columns={bookingColumns} pageSize={5} /> : null}
    {tab === "finance" ? <div className="flex flex-col gap-4"><div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[
      [t("admin.businessDetail.onlineIncome"), financeRow?.finance.onlinePayments ?? 0], [t("admin.finance.commission"), financeRow?.finance.commission ?? 0], [t("admin.finance.refunds"), financeRow?.finance.refunds ?? 0], [t("admin.finance.businessShare"), financeRow?.finance.businessShare ?? 0],
    ].map(([label, value]) => <div key={String(label)} className="rounded-xl bg-admin-soft p-3"><p className="text-micro text-admin-muted">{label}</p><p className="mt-2 text-sm font-extrabold">{formatNumber(Number(value))} <span className="text-micro font-normal">{t("common.currency")}</span></p></div>)}</div><DataTable prefix="sub_finance_" title={t("admin.businessDetail.businessLedgerTitle")} rows={financeRow?.finance.entries ?? []} columns={ledgerColumns} pageSize={5} /></div> : null}
    {tab === "package" ? <div className="flex flex-col gap-3"><div className="flex justify-end"><AdminButton size="sm" onClick={() => setPackageOpen(true)}>{t("admin.businessDetail.assignPackageTitle")}</AdminButton></div><AdminState loading={packages.loading} error={packages.error} onRetry={packages.reload} empty={!packages.loading && !packages.error && (packages.data?.length ?? 0) === 0}><div className="grid gap-3">{(packages.data ?? []).map((assignment: BusinessPackage) => <AdminPanel key={assignment.id} className="flex flex-wrap items-center gap-3 p-4"><div className="min-w-0 flex-1"><p className="text-sm font-bold">{assignment.packageName ?? assignment.packageId}</p><p className="mt-1 text-xs text-admin-muted">{t("admin.businessDetail.expiresOn", { date: formatJalaliDate(assignment.expiresAt) })}</p></div><AdminBadge tone={assignment.status === "active" ? "success" : "neutral"}>{assignment.status === "active" ? t("admin.common.active") : t("admin.businessDetail.expiredLabel")}</AdminBadge><span className="text-xs">{formatNumber(assignment.packagePrice ?? 0)} {t("common.currency")}</span></AdminPanel>)}</div></AdminState></div> : null}
    {tab === "reviews" ? <AdminState loading={reviews.loading} error={reviews.error} onRetry={reviews.reload} empty={!reviews.loading && !reviews.error && (reviews.data?.length ?? 0) === 0}><div className="grid gap-3">{(reviews.data ?? []).map((review: BusinessReview) => <AdminPanel key={review.id} className="p-4"><div className="flex items-start gap-3"><AdminAvatar name={review.customerName} id={review.customerId} src={review.customerAvatarUrl} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><b className="text-xs">{review.customerName}</b><span className="text-xs text-admin-orange">★ {formatDecimal(review.rating)}</span></div><p className="mt-2 text-xs leading-6 text-admin-muted">{review.text}</p><p className="mt-2 text-micro text-admin-muted">{formatJalaliDate(review.createdAt)}</p></div></div></AdminPanel>)}</div></AdminState> : null}
    <ServiceFormDrawer open={serviceForm.open} onOpenChange={(open) => setServiceForm({ open })} business={business} service={serviceForm.service} onSaved={onChanged} />
    <StaffFormDrawer open={staffForm.open} onOpenChange={(open) => setStaffForm({ open })} business={business} staff={staffForm.staff} onSaved={onChanged} />
    <ScheduleFormDrawer open={scheduleForm.open} onOpenChange={(open) => setScheduleForm({ open })} business={business} rule={scheduleForm.rule} onSaved={onChanged} />
    <PackageAssignDrawer business={business} open={packageOpen} onOpenChange={setPackageOpen} onSaved={() => { void onChanged(); setPackageOpen(false); }} />
  </div>;
}

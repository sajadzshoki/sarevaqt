import {
  IconBuildingStore,
  IconCircleCheck,
  IconClock,
  IconEdit,
  IconPlus,
  IconRefresh,
  IconShieldX,
} from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import {
  AdminBadge,
  AdminButton,
  AdminConfirmDialog,
  AdminPageHeader,
  AdminStatCard,
  useAdminToast,
  type AdminTone,
} from "@/components/admin/AdminPrimitives";
import { DataTable, type AdminColumn, type AdminRowAction } from "@/components/admin/DataTable";
import { BrandMark } from "@/components/base/BrandMark";
import { AdminState } from "@/components/admin/AdminState";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { adminDayKey, adminDayShift, adminRange } from "@/lib/adminReporting";
import { formatJalaliDate, formatNumber } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { adminService } from "@/services";
import type {
  AdminFinanceOverview,
  AdminLocationData,
} from "@/services/types";
import type {
  AdminUser,
  Booking,
  BusinessDetail,
  BusinessStatus,
  Category,
  PlatformPolicy,
} from "@/types/models";
import { BusinessDetailView } from "./BusinessDetail";
import { BusinessFormDrawer } from "./BusinessForms";

const statusNames: Record<BusinessStatus, string> = {
  pending: "در انتظار تأیید",
  approved: "تأیید شده",
  rejected: "رد شده",
  suspended: "تعلیق شده",
};
const statusTones: Record<BusinessStatus, AdminTone> = {
  pending: "warning",
  approved: "success",
  rejected: "danger",
  suspended: "neutral",
};
const statusOf = (business: BusinessDetail): BusinessStatus => business.status ?? "approved";

type ConfirmKind = "approve" | "reject" | "suspend";
interface ConfirmState { kind: ConfirmKind; business: BusinessDetail }

interface ContentProps {
  businesses: BusinessDetail[];
  users: AdminUser[];
  bookings: Booking[];
  categories: Category[];
  locations: AdminLocationData;
  policy: PlatformPolicy;
  finance: AdminFinanceOverview;
  reload: () => void;
}

function activitySeries(items: BusinessDetail[]): number[] {
  const range = adminRange(7);
  return Array.from({ length: 7 }, (_, index) => {
    const day = adminDayShift(range.from, index);
    return items.filter((item) => item.createdAt && adminDayKey(item.createdAt) === day).length;
  });
}

function BusinessesContent({ businesses, users, bookings, categories, locations, policy, finance, reload }: ContentProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useAdminToast();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<BusinessDetail>();
  const [confirm, setConfirm] = useState<ConfirmState>();
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const owners = useMemo(() => users.filter((user) => user.role === "business"
    && (!businesses.some((business) => business.ownerId === user.id) || user.id === editing?.ownerId)), [users, businesses, editing?.ownerId]);
  const categoryNames = useMemo(() => [...new Set([
    ...categories.map((category) => category.name),
    ...businesses.map((business) => business.category),
  ])], [categories, businesses]);
  const bookingCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const booking of bookings) counts.set(booking.businessId, (counts.get(booking.businessId) ?? 0) + 1);
    return counts;
  }, [bookings]);

  const closeDetail = () => {
    const params = new URLSearchParams(searchParams);
    params.delete("detail");
    setSearchParams(params, { replace: true });
  };
  const openCreate = () => { closeDetail(); setEditing(undefined); setFormOpen(true); };
  const openEdit = (business: BusinessDetail) => { closeDetail(); setEditing(business); setFormOpen(true); };
  const openConfirm = (kind: ConfirmKind, business: BusinessDetail) => { setConfirm({ kind, business }); setReason(""); };
  const reloadWithToast = (title: string) => {
    showToast({ title, tone: "success" });
    reload();
  };
  const runConfirm = async () => {
    if (!confirm) return;
    if (confirm.kind === "reject" && !reason.trim()) {
      showToast({ title: "دلیل رد کسب‌وکار الزامی است.", tone: "danger" });
      return;
    }
    setSubmitting(true);
    try {
      const status: BusinessStatus = confirm.kind === "approve" ? "approved" : confirm.kind === "reject" ? "rejected" : "suspended";
      await adminService.updateBusiness(confirm.business.id, {
        status,
        ...(status === "rejected" ? { rejectionReason: reason.trim() } : {}),
      });
      setConfirm(undefined);
      reloadWithToast("تغییر وضعیت ذخیره شد؛ اطلاع‌رسانی به صاحب کسب‌وکار ثبت شد.");
    } catch (cause) {
      showToast({ title: cause instanceof Error ? cause.message : "عملیات انجام نشد.", tone: "danger" });
    } finally {
      setSubmitting(false);
    }
  };
  const bulkApprove = async (selectedRows: BusinessDetail[]) => {
    const pending = selectedRows.filter((business) => statusOf(business) === "pending");
    if (!pending.length) {
      showToast({ title: "تنها کسب‌وکارهای در انتظار تأیید را می‌توان دسته‌ای تأیید کرد.", tone: "info" });
      return;
    }
    setSubmitting(true);
    try {
      for (const business of pending) await adminService.updateBusiness(business.id, { status: "approved" });
      reloadWithToast(`${formatNumber(pending.length)} کسب‌وکار تأیید شد.`);
    } catch (cause) {
      showToast({ title: cause instanceof Error ? cause.message : "عملیات دسته‌ای انجام نشد.", tone: "danger" });
    } finally {
      setSubmitting(false);
    }
  };
  const actionsFor = (business: BusinessDetail): AdminRowAction<BusinessDetail>[] => {
    const status = statusOf(business);
    const actions: AdminRowAction<BusinessDetail>[] = [
      { label: "ویرایش کامل", icon: IconEdit, run: () => openEdit(business) },
    ];
    if (status === "pending") {
      actions.push(
        { label: "تأیید کسب‌وکار", icon: IconCircleCheck, run: () => openConfirm("approve", business) },
        { label: "رد با دلیل", icon: IconShieldX, danger: true, run: () => openConfirm("reject", business) },
      );
    }
    if (status === "approved" || status === "suspended") {
      actions.push({
        label: status === "approved" ? "تعلیق کسب‌وکار" : "لغو تعلیق و تأیید",
        icon: status === "approved" ? IconShieldX : IconCircleCheck,
        danger: status === "approved",
        run: () => openConfirm(status === "approved" ? "suspend" : "approve", business),
      });
    }
    return actions;
  };
  const columns: AdminColumn<BusinessDetail>[] = [
    {
      key: "name",
      label: "کسب‌وکار",
      value: (business) => business.name,
      render: (business) => {
        const owner = users.find((user) => user.id === business.ownerId);
        return <div className="flex min-w-44 items-center gap-2.5">
          <img src={mediaUrl(business.gallery.coverUrl)} alt="" className="hidden size-10 shrink-0 rounded-lg border border-[var(--admin-line)] object-cover sm:block" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="min-w-0 truncate text-xs font-bold">{business.name}</p>
              <BrandMark src={business.logoUrl} size="sm" className="size-6 shrink-0 border border-border shadow-none" />
            </div>
            <p className="mt-0.5 truncate text-[0.625rem] text-[var(--admin-muted)]">{business.category} · {owner?.name ?? business.ownerId ?? "صاحب نامشخص"}</p>
          </div>
        </div>;
      },
    },
    {
      key: "city",
      label: "موقعیت",
      value: (business) => locations.cities.find((city) => city.id === business.cityId)?.name ?? business.cityId ?? "",
      render: (business) => {
        const city = locations.cities.find((item) => item.id === business.cityId);
        const province = locations.provinces.find((item) => item.id === business.provinceId);
        return <div><p>{city?.name ?? business.cityId ?? "—"}</p><p className="mt-0.5 text-[0.625rem] text-[var(--admin-muted)]">{province?.name ?? ""}</p></div>;
      },
    },
    {
      key: "status",
      label: "وضعیت",
      value: (business) => statusOf(business),
      render: (business) => <div className="space-y-1"><AdminBadge tone={statusTones[statusOf(business)]} dot>{statusNames[statusOf(business)]}</AdminBadge>{statusOf(business) === "rejected" && business.rejectionReason ? <p className="max-w-40 truncate text-[0.625rem] text-[var(--admin-red)]" title={business.rejectionReason}>{business.rejectionReason}</p> : null}</div>,
    },
    {
      key: "mode",
      label: "نوع حضور",
      value: (business) => business.mode ?? "booking",
      render: (business) => business.mode === "showcase" ? "ویترین" : "رزرو آنلاین",
    },
    {
      key: "stats",
      label: "آمار",
      value: (business) => (bookingCounts.get(business.id) ?? 0) + business.reviewCount,
      render: (business) => <div className="flex gap-3 text-[0.625rem] text-[var(--admin-muted)]"><span>{formatNumber(bookingCounts.get(business.id) ?? 0)} نوبت</span><span>{formatNumber(business.reviewCount)} نظر</span></div>,
    },
    {
      key: "created",
      label: "تاریخ ثبت",
      value: (business) => business.createdAt ?? "",
      render: (business) => business.createdAt ? formatJalaliDate(business.createdAt) : "—",
    },
  ];
  const pending = businesses.filter((business) => statusOf(business) === "pending");
  const approved = businesses.filter((business) => statusOf(business) === "approved");
  const rejected = businesses.filter((business) => statusOf(business) === "rejected");

  const stats = [
    { label: "کل کسب‌وکارها", value: businesses.length, icon: IconBuildingStore, tone: "primary" as const, series: activitySeries(businesses), path: "/admin/businesses" },
    { label: "در انتظار تأیید", value: pending.length, icon: IconClock, tone: "warning" as const, series: activitySeries(pending), path: "/admin/businesses?status=pending" },
    { label: "تأیید شده", value: approved.length, icon: IconCircleCheck, tone: "success" as const, series: activitySeries(approved), path: "/admin/businesses?status=approved" },
    { label: "نیازمند توجه", value: pending.length + rejected.length, icon: IconShieldX, tone: "danger" as const, series: activitySeries([...pending, ...rejected]), path: "/admin/businesses?status=rejected" },
  ];
  return <div id="admin-businesses" className="flex flex-col gap-5">
    <AdminPageHeader
      breadcrumb={["پنل مدیریت", "کسب‌وکارها"]}
      title="مدیریت کسب‌وکارها"
      description="تأیید، ویرایش، مشاهده جزئیات و مدیریت وضعیت کسب‌وکارها"
      actions={<><AdminButton tone="ghost" size="sm" onClick={reload}><IconRefresh className="icon-sm" />به‌روزرسانی</AdminButton><AdminButton onClick={openCreate}><IconPlus className="icon-sm" />ایجاد کسب‌وکار</AdminButton></>}
    />
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{stats.map((stat) => <AdminStatCard key={stat.label} icon={stat.icon} label={stat.label} value={stat.value} series={stat.series} tone={stat.tone} onClick={() => navigate(stat.path)} />)}</div>
    <DataTable<BusinessDetail>
      title="لیست کسب‌وکارها"
      rows={businesses}
      columns={columns}
      pageSize={10}
      mobileCards
      search={(business) => `${business.name} ${business.category} ${business.address} ${users.find((user) => user.id === business.ownerId)?.name ?? ""}`}
      filters={[
        { key: "status", label: "وضعیت", value: (business) => statusOf(business), options: [{ value: "pending", label: statusNames.pending }, { value: "approved", label: statusNames.approved }, { value: "rejected", label: statusNames.rejected }, { value: "suspended", label: statusNames.suspended }] },
        { key: "category", label: "دسته‌بندی", value: (business) => business.category, options: categoryNames.map((name) => ({ value: name, label: name })) },
      ]}
      actions={actionsFor}
      bulkActions={() => [{ label: "تأیید انتخاب‌شده‌ها", icon: IconCircleCheck, run: (rows) => { void bulkApprove(rows); } }]}
      detail={(business) => <BusinessDetailView
        business={business}
        users={users}
        bookings={bookings}
        financeRow={finance.rows.find((row) => row.businessId === business.id)}
        onEdit={openEdit}
        onChanged={reload}
      />}
      detailTitle={(business) => business.name}
    />
    <BusinessFormDrawer
      key={`${editing?.id ?? "new"}-${formOpen}`}
      open={formOpen}
      onOpenChange={setFormOpen}
      business={editing}
      owners={owners}
      categories={categories}
      categoryNames={categoryNames}
      locations={locations}
      policy={policy}
      onSaved={async () => { setFormOpen(false); reloadWithToast(editing ? "تغییرات کسب‌وکار ذخیره شد." : "کسب‌وکار جدید تأیید و ایجاد شد."); }}
    />
    <AdminConfirmDialog
      open={Boolean(confirm)}
      onOpenChange={(open) => { if (!open) setConfirm(undefined); }}
      title={confirm?.kind === "approve" ? "تأیید کسب‌وکار" : confirm?.kind === "reject" ? "رد کسب‌وکار" : "تعلیق کسب‌وکار"}
      description={confirm ? `«${confirm.business.name}»` : ""}
      confirmLabel={confirm?.kind === "approve" ? "تأیید" : confirm?.kind === "reject" ? "رد با دلیل" : "تعلیق"}
      danger={confirm?.kind === "reject" || confirm?.kind === "suspend"}
      busy={submitting}
      onConfirm={() => { void runConfirm(); }}
    >
      {confirm?.kind === "reject" ? <label className="mt-4 grid gap-2 text-xs font-bold">دلیل رد<textarea autoFocus value={reason} onChange={(event) => setReason(event.target.value)} rows={3} className="admin-field font-normal" placeholder={t("admin.businesses.rejectionReasonPlaceholder")} /></label> : <p className="mt-3 text-xs leading-6 text-[var(--admin-muted)]">این تصمیم ثبت و به صاحب کسب‌وکار اطلاع‌رسانی می‌شود.</p>}
    </AdminConfirmDialog>
  </div>;
}

export function AdminBusinesses() {
  const resource = useAdminData("admin-businesses-screen", () => Promise.all([
    adminService.getBusinesses(),
    adminService.getUsers(),
    adminService.getBookings(),
    adminService.getCategories(),
    adminService.getLocations(),
    adminService.getPolicy(),
    adminService.getFinance("all"),
  ]));
  return <AdminState resource={resource}>
    {([businesses, users, bookings, categories, locations, policy, finance], reload) => <BusinessesContent
      businesses={businesses}
      users={users}
      bookings={bookings}
      categories={categories}
      locations={locations}
      policy={policy}
      finance={finance}
      reload={reload}
    />}
  </AdminState>;
}

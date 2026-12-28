import { IconBuildingStore, IconCheck, IconGift, IconUserPlus, IconUsers } from "@tabler/icons-react";
import {
  AdminBadge,
  AdminPageHeader,
  AdminPanel,
  AdminStatCard,
} from "@/components/admin/AdminPrimitives";
import { DataTable, type AdminColumn } from "@/components/admin/DataTable";
import { AdminState } from "@/components/admin/AdminState";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { formatJalaliDate, formatNumber } from "@/lib/format";
import { referralService, type AdminReferralCount, type AdminReferralCoupon, type AdminReferralRecord } from "@/services";

type CountRow = AdminReferralCount & { id: string };

const recordColumns: AdminColumn<AdminReferralRecord>[] = [
  {
    key: "referrer",
    label: t("admin.referrals.colReferrer"),
    value: (row) => row.referrerName,
    render: (row) => (
      <span className="flex items-center gap-2">
        <span className="font-bold">{row.referrerName || "—"}</span>
        <AdminBadge tone={row.referrerKind === "business" ? "primary" : "info"}>
          {t(row.referrerKind === "business" ? "admin.referrals.kindBusiness" : "admin.referrals.kindUser")}
        </AdminBadge>
      </span>
    ),
  },
  { key: "code", label: t("admin.referrals.colCode"), value: (row) => row.code, render: (row) => <span dir="ltr" className="font-bold tracking-widest">{row.code}</span> },
  { key: "invitee", label: t("admin.referrals.colInvitee"), value: (row) => row.inviteeName, render: (row) => row.inviteeName || "—" },
  {
    key: "status",
    label: t("admin.referrals.colStatus"),
    value: (row) => row.status,
    render: (row) => (
      <AdminBadge tone={row.status === "qualified" ? "success" : "neutral"}>
        {t(row.status === "qualified" ? "admin.referrals.statusQualified" : "admin.referrals.statusRegistered")}
      </AdminBadge>
    ),
  },
  { key: "createdAt", label: t("admin.referrals.colDate"), value: (row) => row.createdAt, render: (row) => formatJalaliDate(row.createdAt) },
];

const countColumns: AdminColumn<CountRow>[] = [
  {
    key: "referrer",
    label: t("admin.referrals.colReferrer"),
    value: (row) => row.name,
    render: (row) => (
      <span className="flex items-center gap-2">
        <span className="font-bold">{row.name || "—"}</span>
        <AdminBadge tone={row.kind === "business" ? "primary" : "info"}>
          {t(row.kind === "business" ? "admin.referrals.kindBusiness" : "admin.referrals.kindUser")}
        </AdminBadge>
      </span>
    ),
  },
  { key: "code", label: t("admin.referrals.colCode"), value: (row) => row.code, render: (row) => <span dir="ltr" className="font-bold tracking-widest">{row.code}</span> },
  { key: "total", label: t("admin.referrals.colTotal"), value: (row) => row.total, render: (row) => formatNumber(row.total) },
  { key: "qualified", label: t("admin.referrals.colQualifiedCount"), value: (row) => row.qualified, render: (row) => formatNumber(row.qualified) },
];

const couponColumns: AdminColumn<AdminReferralCoupon>[] = [
  { key: "user", label: t("admin.referrals.colCouponUser"), value: (row) => row.userName, render: (row) => <span className="font-bold">{row.userName || "—"}</span> },
  {
    key: "status",
    label: t("admin.referrals.colCouponStatus"),
    value: (row) => row.status,
    render: (row) => (
      <AdminBadge tone={row.status === "used" ? "warning" : "success"}>
        {t(row.status === "used" ? "admin.referrals.couponUsed" : "admin.referrals.couponAvailable")}
      </AdminBadge>
    ),
  },
  {
    key: "terms",
    label: t("admin.referrals.colCouponTerms"),
    value: (row) => row.discountPercent,
    render: (row) => `${formatNumber(row.discountPercent)}${t("common.percentMark")}${row.maxDiscountAmount != null ? ` · ${t("referral.couponCap", { amount: formatNumber(row.maxDiscountAmount) })}` : ""}`,
  },
  {
    key: "discount",
    label: t("admin.referrals.colCouponDiscount"),
    value: (row) => row.discountAmount ?? 0,
    render: (row) => (row.discountAmount != null ? t("common.price", { amount: formatNumber(row.discountAmount) }) : "—"),
  },
  { key: "issuedAt", label: t("admin.referrals.colDate"), value: (row) => row.issuedAt, render: (row) => formatJalaliDate(row.issuedAt) },
];

/** Admin referrals (REF-1/2, D137/D138): invite records, per-referrer counts, coupons and subsidy cost. */
export function AdminReferrals() {
  const resource = useAdminData("admin-referrals", async () => ({
    records: await Promise.resolve(referralService.listAdmin()),
    counts: await Promise.resolve(referralService.listAdminCounts()),
    coupons: await Promise.resolve(referralService.getAdminCoupons()),
  }));

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        breadcrumb={[t("admin.referrals.title")]}
        title={t("admin.referrals.title")}
        description={t("admin.referrals.description")}
      />
      <AdminState resource={resource}>
        {({ records, counts, coupons }) => {
          const qualified = records.filter((record) => record.status === "qualified").length;
          const userReferrers = counts.filter((count) => count.kind === "user").length;
          const businessReferrers = counts.filter((count) => count.kind === "business").length;
          const countRows: CountRow[] = counts.map((count) => ({ ...count, id: `${count.kind}:${count.id}` }));
          return (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <AdminStatCard icon={IconUserPlus} label={t("admin.referrals.total")} value={records.length} series={[0, records.length]} tone="primary" />
                <AdminStatCard icon={IconCheck} label={t("admin.referrals.qualified")} value={qualified} series={[0, qualified]} tone="success" />
                <AdminStatCard icon={IconUsers} label={t("admin.referrals.userReferrers")} value={userReferrers} series={[0, userReferrers]} tone="info" />
                <AdminStatCard icon={IconBuildingStore} label={t("admin.referrals.businessReferrers")} value={businessReferrers} series={[0, businessReferrers]} tone="warning" />
                <AdminStatCard icon={IconGift} label={t("admin.referrals.subsidyTotal")} value={coupons.subsidyTotal} unit={t("common.currency")} series={[0, coupons.subsidyTotal]} tone="danger" />
              </div>
              <AdminPanel className="p-0">
                <DataTable<AdminReferralRecord>
                  title={t("admin.referrals.title")}
                  rows={records}
                  columns={recordColumns}
                  search={(row) => `${row.referrerName} ${row.inviteeName} ${row.code}`}
                  filters={[
                    {
                      key: "status",
                      label: t("admin.referrals.colStatus"),
                      options: [
                        { value: "all", label: t("admin.referrals.filterAll") },
                        { value: "registered", label: t("admin.referrals.statusRegistered") },
                        { value: "qualified", label: t("admin.referrals.statusQualified") },
                      ],
                      value: (row) => row.status,
                    },
                    {
                      key: "kind",
                      label: t("admin.referrals.colReferrer"),
                      options: [
                        { value: "all", label: t("admin.referrals.filterAll") },
                        { value: "user", label: t("admin.referrals.kindUser") },
                        { value: "business", label: t("admin.referrals.kindBusiness") },
                      ],
                      value: (row) => row.referrerKind,
                    },
                  ]}
                />
              </AdminPanel>
              <AdminPanel className="p-0">
                <DataTable<CountRow>
                  title={t("admin.referrals.countsTitle")}
                  rows={countRows}
                  columns={countColumns}
                  search={(row) => `${row.name} ${row.code}`}
                />
              </AdminPanel>
              <AdminPanel className="p-0">
                <DataTable<AdminReferralCoupon>
                  title={t("admin.referrals.couponsTitle")}
                  rows={coupons.coupons}
                  columns={couponColumns}
                  search={(row) => `${row.userName} ${row.id}`}
                />
              </AdminPanel>
            </>
          );
        }}
      </AdminState>
    </div>
  );
}

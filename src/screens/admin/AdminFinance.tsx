import {
  IconArrowBackUp,
  IconBuildingStore,
  IconPackage,
  IconPercentage,
  IconWallet,
} from "@tabler/icons-react";
import { useSearchParams } from "react-router";
import {
  AdminBadge,
  AdminButton,
  AdminDateRangePicker,
  AdminPageHeader,
  AdminStatCard,
  AdminTabs,
  type AdminDateRange,
} from "@/components/admin/AdminPrimitives";
import { DataTable, type AdminColumn } from "@/components/admin/DataTable";
import { scenarioNow } from "@/mocks/scenario";
import { AdminState } from "@/components/admin/AdminState";
import { useAdminData } from "@/composables/useAdminData";
import { t, type MessageKey } from "@/i18n";
import { formatJalaliDate, formatJalaliDayMonth, formatNumber, formatTime } from "@/lib/format";
import { summarizeLedger } from "@/lib/ledger";
import { adminService } from "@/services";
import type { FinanceData, FinancePeriod, LedgerEntry, LedgerType } from "@/types/models";
import { AdminSettlements } from "./AdminSettlements";

const ledgerTypeMessages: Record<LedgerType, MessageKey> = {
  online_payment: "admin.finance.typeOnlinePayment",
  commission: "admin.finance.typeCommission",
  commission_reversal: "admin.finance.typeCommissionReversal",
  business_share: "admin.finance.typeBusinessShare",
  refund: "admin.finance.typeRefund",
  package_sale: "admin.finance.typePackageSale",
  referral_subsidy: "admin.finance.typeReferralSubsidy",
  manual_booking: "admin.finance.typeManualBooking",
};

const ledgerTypeTones: Record<LedgerType, "success" | "warning" | "info" | "primary" | "danger" | "neutral"> = {
  online_payment: "success",
  commission: "warning",
  commission_reversal: "info",
  business_share: "primary",
  refund: "danger",
  package_sale: "neutral",
  referral_subsidy: "warning",
  manual_booking: "info",
};

type LedgerRow = LedgerEntry & { businessName: string };
type BusinessRow = { id: string; businessName: string; finance: FinanceData };
type MonthRow = {
  id: string;
  month: string;
  onlinePayments: number;
  packageSales: number;
  commission: number;
  netCommission: number;
  refunds: number;
  businessShare: number;
  count: number;
};

function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function monthLabel(month: string): string {
  return formatJalaliDayMonth(`${month}-15T12:00:00Z`);
}

function monthRows(entries: readonly LedgerEntry[]): MonthRow[] {
  const groups = new Map<string, LedgerEntry[]>();
  for (const entry of entries) {
    const key = entry.createdAt.slice(0, 7);
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, monthEntries]) => {
      const summary = summarizeLedger(monthEntries, `${month}-15T12:00:00Z`, "all");
      return {
        id: month,
        month,
        onlinePayments: summary.onlinePayments,
        packageSales: summary.packageSales,
        commission: summary.commission,
        netCommission: summary.netCommission,
        refunds: summary.refunds,
        businessShare: summary.businessShare,
        count: monthEntries.length,
      };
    });
}

export function AdminFinance() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") ?? "summary";
  const period: FinancePeriod = params.get("period") === "all" ? "all" : "month";
  const from = params.get("from")?.slice(0, 10) || null;
  const to = params.get("to")?.slice(0, 10) || null;
  const hasRange = Boolean(from || to);
  const resource = useAdminData(`admin-finance:${period}`, () => adminService.getFinance(period));

  const setParam = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(updates)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  };

  const inRange = (entry: LedgerEntry) => {
    const day = entry.createdAt.slice(0, 10);
    return (!from || day >= from) && (!to || day <= to);
  };

  return <div className="flex flex-col gap-5">
    <AdminPageHeader
      breadcrumb={[t("admin.finance.title")]}
      title={t("admin.finance.title")}
      description={t("admin.finance.description")}
      actions={<div className="flex flex-wrap items-center gap-2">
        <AdminButton tone={!hasRange && period === "month" ? "primary" : "soft"} size="sm" onClick={() => setParam({ period: "month", from: null, to: null })}>
          {t("admin.common.month")}
        </AdminButton>
        <AdminButton tone={!hasRange && period === "all" ? "primary" : "soft"} size="sm" onClick={() => setParam({ period: "all", from: null, to: null })}>
          {t("admin.common.all")}
        </AdminButton>
        <span className="hidden sm:inline">
          <AdminDateRangePicker
            value={{
              from: from ? new Date(`${from}T12:00:00`) : new Date(scenarioNow().getTime() - 29 * 86_400_000),
              to: to ? new Date(`${to}T12:00:00`) : new Date(),
            }}
            onChange={(range: AdminDateRange) => setParam({ from: dayKey(range.from), to: dayKey(range.to) })}
          />
        </span>
        {hasRange ? <AdminButton tone="ghost" size="sm" onClick={() => setParam({ from: null, to: null })}>{t("admin.finance.clearRange")}</AdminButton> : null}
      </div>}
    />
    {hasRange ? <p className="text-xs text-admin-muted">
      {t("admin.finance.rangeActive")}: {from ? formatJalaliDate(`${from}T12:00:00Z`) : "…"} {t("admin.finance.rangeTo")} {to ? formatJalaliDate(`${to}T12:00:00Z`) : "…"}
    </p> : null}
    <AdminTabs
      label={t("admin.finance.title")}
      value={tab}
      onChange={(id) => setParam({ tab: id === "summary" ? null : id })}
      items={[
        { id: "summary", label: t("admin.finance.tabSummary") },
        { id: "ledger", label: t("admin.finance.tabLedger") },
        { id: "settlements", label: t("admin.finance.tabSettlements") },
        { id: "report", label: t("admin.finance.tabReport") },
      ]}
    />
    {tab === "settlements" ? <AdminSettlements onChanged={resource.reload} /> : (
      <AdminState resource={resource}>{(data) => {
        const total = hasRange
          ? summarizeLedger(data.total.entries.filter(inRange), data.total.serverTime, "all")
          : data.total;
        const businessRows: BusinessRow[] = data.rows.map((row) => ({
          id: row.businessId,
          businessName: row.businessName,
          finance: hasRange
            ? summarizeLedger(row.finance.entries.filter(inRange), row.finance.serverTime, "all")
            : row.finance,
        }));
        const months = monthRows(total.entries);
        const series = (pick: (row: MonthRow) => number) => {
          const values = months.map(pick);
          return values.length ? values : [0];
        };
        const ledgerRows: LedgerRow[] = total.entries.map((entry) => ({
          ...entry,
          businessName: businessRows.find((row) => row.id === entry.businessId)?.businessName ?? entry.businessId,
        }));
        const businessColumns: AdminColumn<BusinessRow>[] = [
          { key: "business", label: t("admin.common.business"), value: (row) => row.businessName, render: (row) => <span className="font-bold">{row.businessName}</span> },
          { key: "onlinePayments", label: t("admin.finance.onlinePayments"), value: (row) => row.finance.onlinePayments, render: (row) => formatNumber(row.finance.onlinePayments) },
          { key: "packageSales", label: t("admin.finance.packageSales"), value: (row) => row.finance.packageSales, render: (row) => formatNumber(row.finance.packageSales), hideBelowXl: true },
          { key: "commission", label: t("admin.finance.commission"), value: (row) => row.finance.commission, render: (row) => formatNumber(row.finance.commission) },
          { key: "refunds", label: t("admin.finance.refunds"), value: (row) => row.finance.refunds, render: (row) => formatNumber(row.finance.refunds), hideBelowXl: true },
          { key: "businessShare", label: t("admin.finance.businessShare"), value: (row) => row.finance.businessShare, render: (row) => formatNumber(row.finance.businessShare) },
        ];
        const ledgerColumns: AdminColumn<LedgerRow>[] = [
          {
            key: "createdAt",
            label: t("admin.common.date"),
            value: (row) => formatJalaliDate(row.createdAt),
            sortValue: (row) => row.createdAt,
            render: (row) => <span>{formatJalaliDate(row.createdAt)}<span className="block text-caption text-admin-muted">{formatTime(row.createdAt)}</span></span>,
          },
          { key: "business", label: t("admin.common.business"), value: (row) => row.businessName, render: (row) => <span className="font-bold">{row.businessName}</span> },
          {
            key: "type",
            label: t("admin.common.status"),
            value: (row) => t(ledgerTypeMessages[row.type]),
            render: (row) => <AdminBadge tone={ledgerTypeTones[row.type]}>{t(ledgerTypeMessages[row.type])}</AdminBadge>,
          },
          {
            key: "amount",
            label: t("admin.common.amount"),
            value: (row) => row.amount,
            render: (row) => <span className={row.amount < 0 ? "font-bold text-admin-red" : "font-bold text-admin-green"} dir="ltr">
              {row.amount > 0 ? "+" : "−"}{formatNumber(Math.abs(row.amount))}
            </span>,
          },
          {
            key: "entryStatus",
            label: t("admin.common.status"),
            value: (row) => row.status,
            render: (row) => <AdminBadge tone={row.status === "settled" ? "success" : "warning"} dot>
              {t(row.status === "settled" ? "admin.finance.ledgerSettled" : "admin.finance.ledgerPending")}
            </AdminBadge>,
            hideBelowXl: true,
          },
          {
            key: "reference",
            label: t("admin.finance.reference"),
            value: (row) => row.bookingId ?? row.packageId ?? row.id,
            render: (row) => <span className="font-mono text-caption" dir="ltr">{(row.bookingId ?? row.packageId ?? row.id).slice(-12)}</span>,
            hideBelowXl: true,
          },
        ];
        const reportColumns: AdminColumn<MonthRow>[] = [
          { key: "month", label: t("admin.finance.month"), value: (row) => monthLabel(row.month), render: (row) => <span className="font-bold">{monthLabel(row.month)}</span> },
          { key: "onlinePayments", label: t("admin.finance.onlinePayments"), value: (row) => row.onlinePayments, render: (row) => formatNumber(row.onlinePayments) },
          { key: "packageSales", label: t("admin.finance.packageSales"), value: (row) => row.packageSales, render: (row) => formatNumber(row.packageSales), hideBelowXl: true },
          { key: "commission", label: t("admin.finance.commission"), value: (row) => row.commission, render: (row) => formatNumber(row.commission) },
          { key: "refunds", label: t("admin.finance.refunds"), value: (row) => row.refunds, render: (row) => formatNumber(row.refunds), hideBelowXl: true },
          { key: "businessShare", label: t("admin.finance.businessShare"), value: (row) => row.businessShare, render: (row) => formatNumber(row.businessShare) },
          { key: "count", label: t("admin.finance.entriesCount"), value: (row) => row.count, render: (row) => formatNumber(row.count), hideBelowXl: true },
        ];

        if (tab === "ledger") {
          return <DataTable<LedgerRow>
            title={t("admin.finance.tabLedger")}
            rows={ledgerRows}
            columns={ledgerColumns}
            pageSize={10}
            prefix="lg-"
            mobileCards
            search={(row) => `${row.businessName} ${row.bookingId ?? ""} ${row.packageId ?? ""} ${row.id}`}
            filters={[
              {
                key: "type",
                label: t("admin.finance.tabLedger"),
                value: (row) => row.type,
                options: (Object.keys(ledgerTypeMessages) as LedgerType[]).map((type) => ({ value: type, label: t(ledgerTypeMessages[type]) })),
              },
              {
                key: "business",
                label: t("admin.common.business"),
                value: (row) => row.businessId,
                options: businessRows.map((row) => ({ value: row.id, label: row.businessName })),
              },
              {
                key: "entryStatus",
                label: t("admin.common.status"),
                value: (row) => row.status,
                options: [
                  { value: "settled", label: t("admin.finance.ledgerSettled") },
                  { value: "pending", label: t("admin.finance.ledgerPending") },
                ],
              },
            ]}
            detail={(row) => <div className="flex flex-col gap-3 text-sm">
              <p className="flex items-center justify-between"><span className="text-admin-muted">{t("admin.common.business")}</span><strong>{row.businessName}</strong></p>
              <p className="flex items-center justify-between"><span className="text-admin-muted">{t("admin.finance.tabLedger")}</span><AdminBadge tone={ledgerTypeTones[row.type]}>{t(ledgerTypeMessages[row.type])}</AdminBadge></p>
              <p className="flex items-center justify-between"><span className="text-admin-muted">{t("admin.common.amount")}</span><strong dir="ltr">{row.amount > 0 ? "+" : "−"}{formatNumber(Math.abs(row.amount))} {t("common.currency")}</strong></p>
              <p className="flex items-center justify-between"><span className="text-admin-muted">{t("admin.common.status")}</span><AdminBadge tone={row.status === "settled" ? "success" : "warning"}>{t(row.status === "settled" ? "admin.finance.ledgerSettled" : "admin.finance.ledgerPending")}</AdminBadge></p>
              <p className="flex items-center justify-between"><span className="text-admin-muted">{t("admin.common.date")}</span><span>{formatJalaliDate(row.createdAt)} · {formatTime(row.createdAt)}</span></p>
              <p className="text-caption text-admin-muted" dir="ltr">{row.id}</p>
            </div>}
            detailTitle={(row) => `${t(ledgerTypeMessages[row.type])} · ${row.businessName}`}
          />;
        }

        if (tab === "report") {
          return <DataTable<MonthRow>
            title={t("admin.finance.tabReport")}
            rows={months}
            columns={reportColumns}
            pageSize={12}
            prefix="rp-"
            mobileCards
            search={(row) => `${monthLabel(row.month)} ${row.month}`}
          />;
        }

        return <div className="flex flex-col gap-5">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <AdminStatCard icon={IconWallet} label={t("admin.finance.onlinePayments")} value={total.onlinePayments} unit={t("common.currency")} tone="success" series={series((row) => row.onlinePayments)} onClick={() => setParam({ tab: "ledger" })} />
            <AdminStatCard icon={IconPackage} label={t("admin.finance.packageSales")} value={total.packageSales} unit={t("common.currency")} tone="info" series={series((row) => row.packageSales)} onClick={() => setParam({ tab: "ledger" })} />
            <AdminStatCard icon={IconPercentage} label={t("admin.finance.commission")} value={total.commission} unit={t("common.currency")} tone="warning" series={series((row) => row.commission)} onClick={() => setParam({ tab: "ledger" })} />
            <AdminStatCard icon={IconPercentage} label={t("admin.finance.netCommission")} value={total.netCommission} unit={t("common.currency")} tone="danger" series={series((row) => row.netCommission)} onClick={() => setParam({ tab: "ledger" })} />
            <AdminStatCard icon={IconArrowBackUp} label={t("admin.finance.refunds")} value={total.refunds} unit={t("common.currency")} tone="danger" series={series((row) => row.refunds)} onClick={() => setParam({ tab: "ledger" })} />
            <AdminStatCard icon={IconBuildingStore} label={t("admin.finance.businessShare")} value={total.businessShare} unit={t("common.currency")} tone="primary" series={series((row) => row.businessShare)} onClick={() => setParam({ tab: "ledger" })} />
          </div>
          <DataTable<BusinessRow>
            title={t("admin.finance.total")}
            rows={businessRows}
            columns={businessColumns}
            pageSize={10}
            prefix="sb-"
            mobileCards
            search={(row) => row.businessName}
            detail={(row) => <div className="flex flex-col gap-2">
              <p className="text-sm font-extrabold">{row.businessName}</p>
              {[
                [t("admin.finance.onlinePayments"), row.finance.onlinePayments],
                [t("admin.finance.packageSales"), row.finance.packageSales],
                [t("admin.finance.grossCommission"), row.finance.grossCommission],
                [t("admin.finance.commissionReversed"), row.finance.commissionReversed],
                [t("admin.finance.commission"), row.finance.commission],
                [t("admin.finance.referralSubsidy"), row.finance.referralSubsidy],
                [t("admin.finance.netCommission"), row.finance.netCommission],
                [t("admin.finance.refunds"), row.finance.refunds],
                [t("admin.finance.businessShare"), row.finance.businessShare],
              ].map(([label, value]) => <p key={String(label)} className="flex items-center justify-between text-xs">
                <span className="text-admin-muted">{label}</span>
                <strong>{formatNumber(Number(value))} {t("common.currency")}</strong>
              </p>)}
            </div>}
            detailTitle={(row) => row.businessName}
          />
        </div>;
      }}</AdminState>
    )}
  </div>;
}

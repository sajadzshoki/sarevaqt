import { useState } from "react";
import { AdminSection } from "@/components/admin/AdminSection";
import { AdminState } from "@/components/admin/AdminState";
import { AdminCell, AdminTable } from "@/components/admin/AdminTable";
import { SettlementManager } from "@/components/settlement/SettlementManager";
import { Button } from "@/components/base/Button";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { formatNumber } from "@/lib/format";
import { adminService } from "@/services";
import type { FinancePeriod } from "@/types/models";

export function AdminFinance() {
  const [period, setPeriod] = useState<FinancePeriod>("month");
  const resource = useAdminData(`finance:${period}`, () => adminService.getFinance(period));

  return (
    <AdminSection title={t("admin.finance.title")} description={t("admin.finance.description")}>
      <div className="flex gap-2">
        <Button size="sm" variant={period === "month" ? "primary" : "soft"} onClick={() => setPeriod("month")}>{t("admin.common.month")}</Button>
        <Button size="sm" variant={period === "all" ? "primary" : "soft"} onClick={() => setPeriod("all")}>{t("admin.common.all")}</Button>
      </div>
      <AdminState resource={resource} isEmpty={(data) => data.rows.length === 0}>
        {(data) => (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {[
                [t("admin.finance.onlinePayments"), data.total.onlinePayments],
                [t("admin.finance.packageSales"), data.total.packageSales ?? 0],
                [t("admin.finance.commission"), data.total.commission],
                [t("admin.finance.refunds"), data.total.refunds],
                [t("admin.finance.businessShare"), data.total.businessShare],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-lg border border-border bg-surface p-4">
                  <p className="text-small text-text-muted">{label}</p>
                  <p className="mt-2 text-figure text-text">{formatNumber(Number(value))}</p>
                </div>
              ))}
            </div>
            <AdminTable headers={[t("admin.common.business"), t("admin.finance.onlinePayments"), t("admin.finance.packageSales"), t("admin.finance.commission"), t("admin.finance.refunds"), t("admin.finance.businessShare")]}>
              {data.rows.map((row) => (
                <tr key={row.businessId}>
                  <AdminCell>{row.businessName}</AdminCell>
                  <AdminCell>{formatNumber(row.finance.onlinePayments)}</AdminCell>
                  <AdminCell>{formatNumber(row.finance.packageSales ?? 0)}</AdminCell>
                  <AdminCell>{formatNumber(row.finance.commission)}</AdminCell>
                  <AdminCell>{formatNumber(row.finance.refunds)}</AdminCell>
                  <AdminCell>{formatNumber(row.finance.businessShare)}</AdminCell>
                </tr>
              ))}
            </AdminTable>
          </>
        )}
      </AdminState>
      <SettlementManager />
    </AdminSection>
  );
}

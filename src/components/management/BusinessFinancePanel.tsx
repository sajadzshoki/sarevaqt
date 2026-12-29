import { useEffect, useState } from "react";
import { IconCreditCardFilled, IconPhone, IconTrendingUp, IconWallet, IconX } from "@tabler/icons-react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { EmptyState } from "@/components/base/EmptyState";
import { ErrorState } from "@/components/base/ErrorState";
import { ListRow } from "@/components/base/ListRow";
import { Skeleton } from "@/components/base/Skeleton";
import { StatTile } from "@/components/base/StatTile";
import { ManagementPanel } from "@/components/management/ManagementPanel";
import { BusinessSettlementHistory } from "@/components/settlement/BusinessSettlementHistory";
import { useSession } from "@/composables/session";
import { t, type MessageKey } from "@/i18n";
import { formatJalaliDayMonth, formatNumber } from "@/lib/format";
import { businessManagementService } from "@/services";
import type { FinanceData, FinancePeriod, LedgerEntry } from "@/types/models";

const ledgerLabels: Record<LedgerEntry["type"], MessageKey> = {
  online_payment: "manage.panel.onlinePayment",
  commission: "manage.panel.commission",
  commission_reversal: "manage.panel.commissionReversal",
  business_share: "manage.panel.businessShare",
  refund: "manage.panel.refund",
  package_sale: "manage.panel.packageSale",
  referral_subsidy: "manage.panel.referralSubsidy",
  manual_booking: "manage.panel.manualBookingEntry",
};

function FinanceContent({ businessId }: { businessId: string }) {
  const [period, setPeriod] = useState<FinancePeriod>("month");
  const [data, setData] = useState<FinanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError(false);
        }
        return businessManagementService.getFinance(businessId, period);
      })
      .then((result) => { if (active) setData(result); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [businessId, period, revision]);

  if (loading) return <div aria-busy="true" className="grid gap-3"><Skeleton className="h-32 w-full rounded-lg" /><Skeleton className="h-32 w-full rounded-lg" /></div>;
  if (error || !data) return <ErrorState message={t("common.error")} retryLabel={t("common.retry")} onRetry={() => setRevision((value) => value + 1)} />;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <Button variant={period === "month" ? "primary" : "soft"} size="sm" onClick={() => setPeriod("month")}>{t("manage.panel.month")}</Button>
        <Button variant={period === "all" ? "primary" : "soft"} size="sm" onClick={() => setPeriod("all")}>{t("manage.panel.allTime")}</Button>
      </div>
      {data.entries.length === 0 ? <EmptyState message={t("manage.panel.emptyFinance")} /> : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <StatTile icon={IconCreditCardFilled} value={formatNumber(data.onlinePayments)} label={t("manage.panel.onlinePayments")} />
            <StatTile icon={IconTrendingUp} tone="info" value={formatNumber(data.commission)} label={t("manage.panel.commission")} />
            <StatTile icon={IconX} tone="danger" value={formatNumber(data.refunds)} label={t("manage.panel.refunds")} />
            <StatTile icon={IconWallet} tone="success" value={formatNumber(data.businessShare)} label={t("manage.panel.businessShare")} />
            <div className="col-span-2">
              <StatTile icon={IconPhone} tone="info" value={formatNumber(data.manualBookings)} label={t("manage.panel.manualBookings")} />
            </div>
          </div>
          <Card className="flex flex-col gap-2 p-4">
            <p className="text-small text-text-muted">{t("manage.panel.commission")}: {formatNumber(data.grossCommission)} {t("common.currency")}</p>
            <p className="text-small text-text-muted">{t("manage.panel.commissionReversal")}: {formatNumber(data.commissionReversed)} {t("common.currency")}</p>
            <p className="text-body font-bold text-text">{t("manage.panel.businessShare")}: {formatNumber(data.businessShare)} {t("common.currency")}</p>
          </Card>
          <section className="flex flex-col gap-2">
            <h2 className="text-section text-text">{t("manage.panel.ledger")}</h2>
            <ul className="flex flex-col gap-2">
              {data.entries.map((entry) => (
                <li key={entry.id}>
                  <ListRow
                    leading={<IconWallet className="icon-md text-primary" aria-hidden="true" />}
                    title={t(ledgerLabels[entry.type])}
                    subtitle={`${formatJalaliDayMonth(entry.createdAt)} · ${t(entry.status === "settled" ? "manage.panel.settled" : "manage.panel.pending")}`}
                    trailing={<span className={`whitespace-nowrap text-small font-bold ${entry.amount < 0 ? "text-danger" : "text-success"}`}>{entry.amount > 0 ? "+" : "−"}{formatNumber(Math.abs(entry.amount))} {t("common.currency")}</span>}
                  />
                </li>
              ))}
            </ul>
          </section>
          <BusinessSettlementHistory businessId={businessId} />
        </>
      )}
    </div>
  );
}

export function BusinessFinancePanel({ businessId, onBack }: { businessId: string; onBack: () => void }) {
  const { session } = useSession();
  if (session.role !== "business" && session.role !== "admin") {
    return <p role="alert" className="text-small text-danger">{t("manage.panel.forbidden")}</p>;
  }
  return (
    <ManagementPanel businessId={businessId} title={t("manage.panel.financeTitle")} description={t("manage.panel.financeDescription")} onBack={onBack}>
      {(business) => (business.mode ?? "booking") === "showcase" ? (
        <p className="text-small text-text-muted">{t("manage.panel.showcaseHidden")}</p>
      ) : <FinanceContent businessId={businessId} />}
    </ManagementPanel>
  );
}

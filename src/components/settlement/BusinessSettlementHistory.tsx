import { useEffect, useState } from "react";
import { ErrorState } from "@/components/base/ErrorState";
import { Skeleton } from "@/components/base/Skeleton";
import { SettlementHistoryList } from "@/components/settlement/SettlementHistoryList";
import { t } from "@/i18n";
import { businessManagementService } from "@/services";
import type { SettlementData } from "@/types/models";

/** Owner/admin read-only settlement status; no settlement action is exposed here. */
export function BusinessSettlementHistory({ businessId }: { businessId: string }) {
  const [data, setData] = useState<SettlementData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError(false);
        }
        return businessManagementService.getSettlements(businessId);
      })
      .then((result) => { if (active) setData(result); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [businessId, revision]);

  if (loading && !data) return <div aria-busy="true" className="grid gap-2"><Skeleton className="h-20 w-full rounded-lg" /></div>;
  if (error || !data) return <ErrorState message={t("common.error")} retryLabel={t("common.retry")} onRetry={() => setRevision((value) => value + 1)} />;
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-section text-text">{t("frontend.settlement.history")}</h2>
      <SettlementHistoryList items={data.history} />
    </section>
  );
}

import { useEffect, useState } from "react";
import { IconGift, IconPackage } from "@tabler/icons-react";
import { Card } from "@/components/base/Card";
import { EmptyState } from "@/components/base/EmptyState";
import { ErrorState } from "@/components/base/ErrorState";
import { Skeleton } from "@/components/base/Skeleton";
import { StatusBadge } from "@/components/base/StatusBadge";
import { ManagementPanel } from "@/components/management/ManagementPanel";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { formatJalaliDayMonth, formatNumber } from "@/lib/format";
import { packageService } from "@/services";
import type { BusinessPackage, Entitlements } from "@/types/models";

function PackageStatusContent({ businessId, revision, onRetry }: { businessId: string; revision: number; onRetry: () => void }) {
  const [assignments, setAssignments] = useState<BusinessPackage[]>([]);
  const [entitlements, setEntitlements] = useState<Entitlements | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError(false);
        }
        return Promise.all([
          packageService.getAssignments(businessId),
          packageService.getEntitlements(businessId),
        ]);
      })
      .then(([items, entitlement]) => {
        if (!active) return;
        setAssignments(items);
        setEntitlements(entitlement);
      })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [businessId, revision]);

  if (loading) return <div aria-busy="true" className="grid gap-3"><Skeleton className="h-32 w-full rounded-lg" /><Skeleton className="h-32 w-full rounded-lg" /></div>;
  if (error || !entitlements) return <ErrorState message={t("common.error")} retryLabel={t("common.retry")} onRetry={onRetry} />;
  if (assignments.length === 0) return <EmptyState message={t("manage.panel.noPackage")} />;

  const sorted = [...assignments].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-2" aria-label={t("admin.packages.assignments")}>
        <h2 className="text-section text-text">{t("admin.packages.assignments")}</h2>
        <ul className="flex flex-col gap-2">
          {sorted.map((assignment) => (
            <li key={assignment.id}>
              <Card className="flex flex-col gap-2 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <IconPackage className="icon-md text-primary" aria-hidden="true" />
                    <h3 className="text-body font-bold text-text">{assignment.packageName ?? assignment.packageId}</h3>
                  </div>
                  <StatusBadge tone={assignment.status === "active" ? "success" : "info"}>
                    {t(assignment.status === "active" ? "manage.panel.packageActive" : "manage.panel.packageExpired")}
                  </StatusBadge>
                </div>
                <p className="text-small text-text-muted">{t("manage.panel.packageExpiresAt", { date: formatJalaliDayMonth(assignment.expiresAt) })}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex items-center gap-2">
          <IconGift className="icon-md text-primary" aria-hidden="true" />
          <h2 className="text-section text-text">{t("manage.panel.packageEntitlements")}</h2>
        </div>
        {entitlements.features.length > 0 ? (
          <p className="text-body text-text">{t("manage.panel.packageFeatures", { features: entitlements.features.join(", ") })}</p>
        ) : <p className="text-small text-text-muted">—</p>}
        <ul className="flex flex-col gap-2">
          {Object.entries(entitlements.limits).map(([key, value]) => (
            <li key={key} className="rounded-md bg-surface-2 p-3">
              <p className="text-small font-bold text-text">{key === "maxServices" ? t("manage.panel.maxServices", { count: formatNumber(Number(value)) }) : key}</p>
              {key === "maxServices" ? null : <p className="mt-1 text-small text-text-muted" dir="ltr">{String(value)}</p>}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export function BusinessPackagesPanel({ businessId, onBack }: { businessId: string; onBack: () => void }) {
  const { session } = useSession();
  const [revision, setRevision] = useState(0);
  if (session.role !== "business" && session.role !== "admin") {
    return <p role="alert" className="text-small text-danger">{t("manage.panel.forbidden")}</p>;
  }
  return (
    <ManagementPanel businessId={businessId} title={t("manage.panel.packagesTitle")} description={t("manage.panel.packagesDescription")} onBack={onBack}>
      {() => <PackageStatusContent businessId={businessId} revision={revision} onRetry={() => setRevision((value) => value + 1)} />}
    </ManagementPanel>
  );
}

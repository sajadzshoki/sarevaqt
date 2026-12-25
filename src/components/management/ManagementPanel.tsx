import type { ReactNode } from "react";
import { ErrorState } from "@/components/base/ErrorState";
import { Skeleton } from "@/components/base/Skeleton";
import { PageHeader } from "@/components/profile/PageHeader";
import { useBusinessManagement } from "@/composables/useBusinessManagement";
import { t } from "@/i18n";
import type { BusinessDetail } from "@/types/models";

interface ManagementPanelProps {
  businessId: string;
  title: string;
  description: string;
  onBack: () => void;
  children: (business: BusinessDetail, onSaved: (detail: BusinessDetail) => void, reload: () => void) => ReactNode;
}

/** Shared authorized loading/error frame for Phase 5 management sections. */
export function ManagementPanel({ businessId, title, description, onBack, children }: ManagementPanelProps) {
  const { business, loading, error, setBusiness, reload } = useBusinessManagement(businessId);
  return (
    <section className="flex flex-col gap-4">
      <PageHeader title={title} onBack={onBack} />
      {description ? <p className="text-small text-text-muted">{description}</p> : null}
      {loading && !business ? (
        <div aria-busy="true" aria-label={t("common.loading")} className="grid gap-3">
          <Skeleton className="h-32 w-full rounded-lg" />
          <Skeleton className="h-32 w-full rounded-lg" />
        </div>
      ) : error || !business ? (
        <ErrorState message={t("common.error")} retryLabel={t("common.retry")} onRetry={reload} />
      ) : (
        children(business, setBusiness, reload)
      )}
    </section>
  );
}

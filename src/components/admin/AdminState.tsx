import type { ReactNode } from "react";
import { EmptyState } from "@/components/base/EmptyState";
import { ErrorState } from "@/components/base/ErrorState";
import { Skeleton } from "@/components/base/Skeleton";
import type { AdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";

interface AdminStateProps<T> {
  resource: AdminData<T>;
  isEmpty?: (data: T) => boolean;
  children: (data: T, reload: () => void) => ReactNode;
}

/** Shared async states for every admin collection. */
export function AdminState<T>({ resource, isEmpty, children }: AdminStateProps<T>) {
  const { data, loading, error, reload } = resource;
  if (loading && data === undefined) {
    return (
      <div aria-busy="true" aria-label={t("admin.common.loading")} className="grid gap-3">
        <Skeleton className="h-28 w-full rounded-lg" />
        <Skeleton className="h-28 w-full rounded-lg" />
      </div>
    );
  }
  if (error) {
    return <ErrorState message={t("admin.common.error")} retryLabel={t("admin.common.retry")} onRetry={reload} />;
  }
  if (!data || isEmpty?.(data)) {
    return <EmptyState message={t("admin.common.empty")} />;
  }
  return <>{children(data, reload)}</>;
}

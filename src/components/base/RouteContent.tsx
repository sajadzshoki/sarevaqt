import { Suspense, type ReactNode } from "react";
import { useLocation } from "react-router";
import { AppErrorBoundary } from "@/components/base/AppErrorBoundary";
import { ErrorState } from "@/components/base/ErrorState";
import { Skeleton } from "@/components/base/Skeleton";
import { t } from "@/i18n";

interface RouteContentProps {
  children: ReactNode;
  entering: boolean;
  fallbackFade: boolean;
  loading?: ReactNode;
  error?: ReactNode;
}

function DefaultLoading() {
  return (
    <main
      aria-busy="true"
      aria-label={t("common.loading")}
      className="flex flex-col gap-5 px-4 pb-nav pt-safe"
    >
      <Skeleton className="h-40 w-full rounded-lg" />
      <Skeleton className="h-24 w-full rounded-lg" />
      <Skeleton className="h-24 w-full rounded-lg" />
    </main>
  );
}

function DefaultError() {
  return (
    <main className="flex min-h-dvh items-center px-4 pb-nav pt-safe">
      <ErrorState
        message={t("common.error")}
        retryLabel={t("common.retry")}
        onRetry={() => window.location.reload()}
      />
    </main>
  );
}

/**
 * Key and animate only route content. Persistent layout siblings (notably the
 * customer nav) stay mounted while the Outlet changes or suspends.
 */
export function RouteContent({ children, entering, fallbackFade, loading, error }: RouteContentProps) {
  const location = useLocation();
  return (
    <div key={location.pathname} data-enter={entering} className={fallbackFade ? "animate-screen" : undefined}>
      <AppErrorBoundary fallback={error ?? <DefaultError />}>
        <Suspense fallback={loading ?? <DefaultLoading />}>{children}</Suspense>
      </AppErrorBoundary>
    </div>
  );
}

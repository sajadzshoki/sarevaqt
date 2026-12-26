import { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router";
import { EmptyState } from "@/components/base/EmptyState";
import { ErrorState } from "@/components/base/ErrorState";
import { Markdown } from "@/components/base/Markdown";
import { PageHeader } from "@/components/base/PageHeader";
import { Skeleton } from "@/components/base/Skeleton";
import { useBackOrHome } from "@/lib/useBackOrHome";
import { t } from "@/i18n";
import { contentService } from "@/services";
import type { ContentPage, ContentSlug } from "@/types/models";

const slugs: ContentSlug[] = ["about", "terms", "privacy"];

export function ContentScreen() {
  const { slug = "" } = useParams();
  const [page, setPage] = useState<ContentPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const goBack = useBackOrHome();

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        setLoading(true);
        setError(false);
      }
      return contentService.getPage(slug as ContentSlug);
    }).then((result) => {
      if (active) setPage(result);
    }).catch(() => { if (active) setError(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug, revision]);

  if (!slugs.includes(slug as ContentSlug)) return <Navigate to="/profile/content/about" replace />;
  return <main className="flex min-h-dvh flex-col gap-5 px-4 pb-nav pt-safe">
    <PageHeader title={page?.title ?? t("content.title")} onBack={goBack} />
    {loading ? <div className="flex flex-col gap-3"><Skeleton className="h-28 w-full rounded-lg" /><Skeleton className="h-48 w-full rounded-lg" /></div>
      : error ? <ErrorState message={t("common.error")} retryLabel={t("common.retry")} onRetry={() => setRevision((value) => value + 1)} />
        : !page ? <EmptyState message={t("content.notFound")} />
          : <article className="rounded-xl border border-border bg-surface p-5 shadow-card"><Markdown source={page.markdown} /></article>}
  </main>;
}

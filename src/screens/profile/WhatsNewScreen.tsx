import { useEffect, useState } from "react";
import { EmptyState } from "@/components/base/EmptyState";
import { ErrorState } from "@/components/base/ErrorState";
import { Markdown } from "@/components/base/Markdown";
import { PageHeader } from "@/components/base/PageHeader";
import { Skeleton } from "@/components/base/Skeleton";
import { useBackOrHome } from "@/lib/useBackOrHome";
import { t } from "@/i18n";
import { releaseService } from "@/services";
import type { AppVersion } from "@/types/models";

export function WhatsNewScreen() {
  const [versions, setVersions] = useState<AppVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const goBack = useBackOrHome();

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) { setLoading(true); setError(false); }
      return releaseService.listRecentReleaseNotes();
    }).then((items) => { if (active) setVersions(items); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [revision]);

  return <main className="flex min-h-dvh flex-col gap-5 px-4 pb-nav pt-safe">
    <PageHeader title={t("versions.whatsNew")} onBack={goBack} />
    {loading ? <div className="flex flex-col gap-3"><Skeleton className="h-32 w-full rounded-lg" /><Skeleton className="h-48 w-full rounded-lg" /></div>
      : error ? <ErrorState message={t("common.error")} retryLabel={t("common.retry")} onRetry={() => setRevision((value) => value + 1)} />
        : versions.length === 0 ? <EmptyState message={t("versions.noVersions")} />
          : <div className="flex flex-col gap-4">{versions.map((version) => <article key={version.id} className="rounded-xl border border-border bg-surface p-4 shadow-card">
            <div className="mb-3 flex flex-wrap items-center gap-2"><h2 className="text-section text-text">{version.versionName}</h2><span dir="ltr" className="text-small text-text-muted">{version.versionCode}</span><span className="text-small text-primary">{version.platform === "myket" ? t("versions.storeMyket") : t("versions.storeBazaar")}</span></div>
            <Markdown source={version.releaseNotesMarkdown} />
            <a href={version.storeUrl} target="_blank" rel="noreferrer noopener" className="mt-4 inline-block text-small text-primary underline">{t("versions.storeLink")}</a>
          </article>)}</div>}
  </main>;
}

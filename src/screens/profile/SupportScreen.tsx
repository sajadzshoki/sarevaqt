import { IconChevronDown, IconHeadset, IconPhone } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Card } from "@/components/base/Card";
import { EmptyState } from "@/components/base/EmptyState";
import { ErrorState } from "@/components/base/ErrorState";
import { Skeleton } from "@/components/base/Skeleton";
import { PageHeader } from "@/components/profile/PageHeader";
import { t } from "@/i18n";
import { contentService } from "@/services";
import type { SupportContent } from "@/types/models";

/** Customer FAQ and support contact, backed by the same admin-managed content as the panel. */
export function SupportScreen() {
  const navigate = useNavigate();
  const [support, setSupport] = useState<SupportContent | null>(null);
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
        return contentService.getSupport();
      })
      .then((result) => { if (active) setSupport(result); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [revision]);

  return (
    <main className="flex min-h-dvh flex-col gap-5 px-4 pb-nav pt-safe">
      <PageHeader title={t("profile.supportPage.title")} onBack={() => navigate("/profile")} />
      {loading ? (
        <div className="flex flex-col gap-3" aria-busy="true" aria-label={t("common.loading")}>
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-48 w-full rounded-lg" />
        </div>
      ) : error ? (
        <ErrorState message={t("common.error")} retryLabel={t("common.retry")} onRetry={() => setRevision((value) => value + 1)} />
      ) : support ? (
        <>
          <Card className="flex items-center gap-3 p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-2 text-primary">
              <IconHeadset className="icon-lg" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-small text-text-muted">{t("profile.supportPage.phoneLabel")}</p>
              <a
                href={`tel:${support.phone}`}
                data-support-phone={support.phone}
                dir="ltr"
                className="mt-1 flex items-center gap-2 text-body font-bold text-primary underline"
              >
                <IconPhone className="icon-md" aria-hidden="true" />
                {support.phone}
              </a>
            </div>
          </Card>
          <section className="flex flex-col gap-3" aria-label={t("profile.supportPage.faq")}>
            <h2 className="px-1 text-section text-text">{t("profile.supportPage.faq")}</h2>
            {support.items.length ? (
              <div className="flex flex-col gap-2">
                {support.items.map((item, index) => (
                  <details
                    key={item.id}
                    open={index === 0}
                    data-faq-item={item.id}
                    className="group rounded-lg border border-border bg-gradient-card p-4 shadow-card"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-body font-bold text-text">
                      <span>{item.question}</span>
                      <IconChevronDown className="icon-md shrink-0 text-primary transition-transform group-open:rotate-180" aria-hidden="true" />
                    </summary>
                    <p className="mt-3 text-body leading-7 text-text-muted">{item.answer}</p>
                  </details>
                ))}
              </div>
            ) : <EmptyState message={t("profile.supportPage.empty")} />}
          </section>
        </>
      ) : null}
    </main>
  );
}

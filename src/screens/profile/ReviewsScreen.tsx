import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useBackOrHome } from "@/lib/useBackOrHome";
import { Card } from "@/components/base/Card";
import { EmptyState } from "@/components/base/EmptyState";
import reviewsEmptyImage from "@/assets/media/empty-state/reviews.png";
import { ErrorState } from "@/components/base/ErrorState";
import { Rating } from "@/components/base/Rating";
import { Skeleton } from "@/components/base/Skeleton";
import { StatusBadge } from "@/components/base/StatusBadge";
import { PageHeader } from "@/components/profile/PageHeader";
import { reviewService } from "@/services";
import { t } from "@/i18n";
import { formatDecimal } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import type { ProfileReview } from "@/types/models";

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

export function ReviewsScreen() {
  const goBack = useBackOrHome();
  const [items, setItems] = useState<ProfileReview[]>([]);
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
        return reviewService.listMine();
      })
      .then((data) => {
        if (active) setItems(data);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [revision]);

  return (
    <main className="flex flex-col gap-4 px-4 pb-nav">
      <PageHeader title={t("profile.reviews.title")} onBack={goBack} />
      {loading ? (
        <div aria-busy="true" aria-label={t("common.loading")} className="grid gap-3">
          <Skeleton className="h-32 w-full rounded-lg" />
          <Skeleton className="h-32 w-full rounded-lg" />
        </div>
      ) : error ? (
        <ErrorState
          message={t("common.error")}
          retryLabel={t("common.retry")}
          onRetry={() => setRevision((value) => value + 1)}
        />
      ) : items.length === 0 ? (
        <EmptyState image={reviewsEmptyImage} message={t("profile.reviews.empty")} />
      ) : (
        <ul className="grid gap-3">
          {items.map((review) => (
            <li key={review.id}>
              <Card className="flex flex-col gap-3 p-4">
                <div className="flex items-center gap-3">
                  {review.businessCoverUrl ? (
                    <img
                      src={mediaUrl(review.businessCoverUrl)}
                      alt=""
                      className="size-12 rounded-lg object-cover"
                    />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/business/${review.businessId}`}
                      className="font-medium text-text hover:text-primary"
                    >
                      {review.businessName}
                    </Link>
                    <p className="text-small text-text-muted">{formatDate(review.createdAt)}</p>
                  </div>
                  <StatusBadge tone={review.source === "booking" ? "success" : "info"}>
                    {t(review.source === "booking" ? "profile.reviews.booking" : "profile.reviews.manual")}
                  </StatusBadge>
                </div>
                <Rating>{formatDecimal(review.rating)}</Rating>
                <p className="text-body text-text">{review.text}</p>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

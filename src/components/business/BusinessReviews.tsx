import { IconUser } from "@tabler/icons-react";
import { Card } from "@/components/base/Card";
import { EmptyState } from "@/components/base/EmptyState";
import { Rating } from "@/components/base/Rating";
import { StatusBadge } from "@/components/base/StatusBadge";
import { Thumb } from "@/components/base/Thumb";
import { t } from "@/i18n";
import { formatDecimal, formatJalaliDate } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import type { BusinessReview } from "@/types/models";

/** Public business reviews; no private customer fields are rendered. */
export function BusinessReviews({ reviews }: { reviews: BusinessReview[] }) {
  if (reviews.length === 0) return <EmptyState message={t("business.emptyReviews")} />;
  return (
    <ul className="flex flex-col gap-2">
      {reviews.map((review) => (
        <li key={review.id}>
          <Card className="flex flex-col gap-3 p-4">
            <div className="flex items-center gap-3">
              {review.customerAvatarUrl ? (
                <Thumb src={mediaUrl(review.customerAvatarUrl)} size="sm" />
              ) : (
                <span className="grid size-12 shrink-0 place-items-center rounded-sm bg-surface-2">
                  <IconUser className="icon-md text-text-muted" aria-hidden="true" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-body font-bold text-text">{review.customerName}</p>
                <p className="text-small text-text-muted">{formatJalaliDate(review.createdAt)}</p>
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
  );
}

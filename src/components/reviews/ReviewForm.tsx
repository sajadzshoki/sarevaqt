import { IconStar, IconStarFilled } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/base/Button";
import { Textarea } from "@/components/base/Textarea";
import { t } from "@/i18n";
import { reviewService } from "@/services";
import { cn } from "@/utils/cn";

interface ReviewFormProps {
  businessId: string;
  bookingId?: string;
  source: "booking" | "manual_customer";
  onCreated?: () => void;
}

const STAR_VALUES = [1, 2, 3, 4, 5] as const;

/** Five tappable stars plus a comment textarea; eligibility is enforced by the review service. */
export function ReviewForm({ businessId, bookingId, source, onCreated }: ReviewFormProps) {
  const [rating, setRating] = useState(5);
  const [hovered, setHovered] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState(false);
  const shownRating = hovered ?? rating;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await reviewService.create({ businessId, bookingId, rating, text, source });
      setCreated(true);
      setText("");
      onCreated?.();
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      setError(code === "review:not_eligible"
        ? t("review.notEligible")
        : code === "review:already_exists"
          ? t("review.alreadyExists")
          : code === "review:authentication_required"
            ? t("review.loginRequired")
            : code === "review:invalid"
              ? t("review.invalid")
              : t("common.error"));
    } finally {
      setSubmitting(false);
    }
  };

  if (created) return <p role="status" className="text-body text-success">{t("review.created")}</p>;

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <span id="review-rating-label" className="text-small text-text-muted">{t("review.ratingLabel")}</span>
        <div
          role="group"
          aria-labelledby="review-rating-label"
          aria-label={t("review.ratingValue", { value: rating })}
          className="flex items-center gap-1"
          onMouseLeave={() => setHovered(null)}
        >
          {STAR_VALUES.map((value) => {
            const filled = value <= shownRating;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={rating === value}
                aria-label={t("review.ratingValue", { value })}
                onClick={() => setRating(value)}
                onMouseEnter={() => setHovered(value)}
                onFocus={() => setHovered(value)}
                onBlur={() => setHovered(null)}
                className="pressable grid size-11 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {filled
                  ? <IconStarFilled className="icon-lg text-rating" aria-hidden="true" />
                  : <IconStar className={cn("icon-lg text-text-muted")} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>
      <Textarea
        label={t("review.textLabel")}
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={t("review.textPlaceholder")}
        required
      />
      <p className="text-small text-text-muted">
        {t(source === "booking" ? "review.bookingHint" : "review.manualHint")}
      </p>
      {error && <p role="alert" className="text-body text-danger">{error}</p>}
      <Button type="submit" block disabled={submitting || !text.trim()}>
        {submitting ? t("common.loading") : t("review.submit")}
      </Button>
    </form>
  );
}

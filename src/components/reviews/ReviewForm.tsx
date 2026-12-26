import { useState } from "react";
import { Button } from "@/components/base/Button";
import { Input } from "@/components/base/Input";
import { Select } from "@/components/base/Select";
import { t } from "@/i18n";
import { formatNumber } from "@/lib/format";
import { reviewService } from "@/services";

interface ReviewFormProps {
  businessId: string;
  bookingId?: string;
  source: "booking" | "manual_customer";
  onCreated?: () => void;
}

/** Rating and text form; eligibility is enforced by the review service. */
export function ReviewForm({ businessId, bookingId, source, onCreated }: ReviewFormProps) {
  const [rating, setRating] = useState("5");
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await reviewService.create({ businessId, bookingId, rating: Number(rating), text, source });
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
      <Select
        label={t("review.ratingLabel")}
        options={[1, 2, 3, 4, 5].map((value) => ({ value: String(value), label: formatNumber(value) }))}
        value={rating}
        onChange={setRating}
      />
      <Input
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
      <Button type="submit" disabled={submitting || !text.trim()}>
        {submitting ? t("common.loading") : t("review.submit")}
      </Button>
    </form>
  );
}

import { useEffect, useState } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { ErrorState } from "@/components/base/ErrorState";
import { Select } from "@/components/base/Select";
import { Skeleton } from "@/components/base/Skeleton";
import { StatusBadge } from "@/components/base/StatusBadge";
import { useSession } from "@/composables/session";
import { businessModeService } from "@/services";
import { t } from "@/i18n";
import { formatNumber } from "@/lib/format";
import type { BusinessMode, BusinessModeStatus } from "@/types/models";

interface BusinessModeSettingsProps {
  businessId: string;
}

/** Settings-only mode editor; the approved business/manage screens are untouched. */
export function BusinessModeSettings({ businessId }: BusinessModeSettingsProps) {
  const { session, update } = useSession();
  const [status, setStatus] = useState<BusinessModeStatus | null>(null);
  const [selected, setSelected] = useState<BusinessMode>("booking");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError("");
        }
        return businessModeService.getStatus(businessId);
      })
      .then((next) => {
        if (!active) return;
        setStatus(next);
        setSelected(next.mode);
      })
      .catch(() => {
        if (active) setError(t("businessMode.error"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [businessId, revision]);

  if (loading) {
    return <Skeleton className="h-44 w-full rounded-lg" />;
  }
  if (error || !status) {
    return (
      <ErrorState
        message={error || t("businessMode.error")}
        retryLabel={t("common.retry")}
        onRetry={() => setRevision((value) => value + 1)}
      />
    );
  }

  const bookingBlocked = selected !== status.mode && selected === "booking" && !status.canSwitchToBooking;
  const showcaseBlocked = selected !== status.mode && selected === "showcase" && !status.canSwitchToShowcase;
  const guardMessage = bookingBlocked
    ? t("businessMode.bookingRequirements")
    : showcaseBlocked
      ? t("businessMode.showcaseBlocked")
      : undefined;

  const save = async () => {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const next = await Promise.resolve().then(() => businessModeService.updateMode(businessId, selected));
      setStatus(next);
      setSelected(next.mode);
      if (session.businessId === businessId) update({ businessMode: next.mode });
      setSaved(true);
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      setError(
        t(
          code === "business_mode:booking_requirements"
            ? "businessMode.bookingRequirements"
            : code === "business_mode:future_bookings"
              ? "businessMode.showcaseBlocked"
              : "businessMode.error",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="flex flex-col gap-4 p-4">
      <div>
        <h2 className="text-section text-text">{t("businessMode.title")}</h2>
        <p className="mt-1 text-small text-text-muted">{t("businessMode.description")}</p>
      </div>
      <Select
        label={t("businessMode.label")}
        options={[
          { value: "booking", label: t("businessMode.booking") },
          { value: "showcase", label: t("businessMode.showcase") },
        ]}
        value={selected}
        onChange={(mode) => {
          setSelected(mode as BusinessMode);
          setError("");
          setSaved(false);
        }}
        helperText={guardMessage ?? t(selected === "booking" ? "businessMode.bookingHint" : "businessMode.showcaseHint")}
      />
      <div className="grid gap-2 text-small">
        <div className="flex items-center justify-between gap-2">
          <span>{t("businessMode.qualifiedService")}</span>
          <StatusBadge tone={status.hasQualifiedService ? "success" : "danger"}>
            {t(status.hasQualifiedService ? "common.yes" : "common.no")}
          </StatusBadge>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span>{t("businessMode.workingSchedule")}</span>
          <StatusBadge tone={status.hasWorkingSchedule ? "success" : "danger"}>
            {t(status.hasWorkingSchedule ? "common.yes" : "common.no")}
          </StatusBadge>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span>{t("businessMode.futureBookings")}</span>
          <span>{formatNumber(status.futureBookings)}</span>
        </div>
      </div>
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
      {saved ? <p role="status" className="text-small text-success">{t("businessMode.saved")}</p> : null}
      <Button
        block
        disabled={saving || Boolean(guardMessage) || selected === status.mode}
        onClick={save}
      >
        {saving ? t("common.loading") : t("businessMode.save")}
      </Button>
    </Card>
  );
}

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/base/Card";
import { t } from "@/i18n";
import { isBookableService, serviceExceedsEveryWorkingBlock } from "@/lib/booking";
import { affectedBookingsForSchedule } from "@/lib/bookingOperations";
import { formatJalaliDate, formatTime } from "@/lib/format";
import { businessManagementService } from "@/services";
import type { Booking, BusinessDetail } from "@/types/models";

/** Read-only owner feedback for schedule/service edits; saved bookings are never changed here. */
export function BookingImpactNotice({ business, enabled = true }: { business: BusinessDetail; enabled?: boolean }) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const bookingMode = (business.mode ?? "booking") === "booking";

  useEffect(() => {
    if (!enabled || !bookingMode) return;
    let active = true;
    void Promise.resolve()
      .then(() => businessManagementService.getAppointments(business.id))
      .then((result) => { if (active) setBookings(result); })
      .catch(() => { if (active) setBookings([]); });
    return () => { active = false; };
  }, [business, enabled, bookingMode]);

  const affected = useMemo(
    () => affectedBookingsForSchedule(business, bookings, business.serverTime ?? new Date()),
    [business, bookings],
  );
  const oversized = business.services.filter((service) => isBookableService(service)
    && serviceExceedsEveryWorkingBlock(business, [service]));
  if (!enabled || !bookingMode) return null;

  return (
    <div className="flex flex-col gap-3" aria-live="polite">
      {oversized.length > 0 ? (
        <p role="alert" className="rounded-lg border border-border bg-surface-2 p-3 text-small text-text">
          {t("manage.panel.serviceDurationWarning")}
        </p>
      ) : null}
      {affected.length > 0 ? (
        <Card className="flex flex-col gap-2 p-4">
          <h3 className="text-body font-bold text-text">{t("manage.panel.affectedBookings")}</h3>
          <p className="text-small text-text-muted">{t("manage.panel.affectedBookingsHint")}</p>
          <ul className="flex flex-col gap-1">
            {affected.map((booking) => (
              <li key={booking.id} className="text-small text-text">
                {booking.serviceName} · {formatJalaliDate(booking.startsAt)} · {formatTime(booking.startsAt)}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}

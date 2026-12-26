import { Card } from "@/components/base/Card";
import { t } from "@/i18n";
import { formatNumber, formatTime } from "@/lib/format";
import { bookingItems, bookingItemsForServices, dateFromTehranDayKey } from "@/lib/booking";
import { showVenueBalance } from "@/lib/bookingOperations";
import { formatJalaliFullDate } from "@/lib/jalali";
import type { Booking, BookingSlot, Service, Staff } from "@/types/models";

interface BookingSummaryProps {
  services?: Service[];
  date: Date | string | null;
  slot?: BookingSlot;
  staff?: Staff;
  booking?: Booking | null;
}

/** Read-only running checkout summary; every money value is integer Toman. */
export function BookingSummary({ services = [], date, slot, staff, booking }: BookingSummaryProps) {
  const items = booking ? bookingItems(booking) : bookingItemsForServices(services);
  if (items.length === 0) return null;
  const price = booking?.totalPrice ?? items.reduce((total, item) => total + item.servicePrice, 0);
  const deposit = booking?.depositAmount ?? items.reduce((total, item) => total + item.depositAmount, 0);
  const balance = booking?.balanceDueAtBusiness ?? items.reduce((total, item) => total + item.balanceDueAtBusiness, 0);
  const duration = booking?.totalDurationMinutes ?? items.reduce((total, item) => total + item.durationMinutes, 0);
  const displayDate = date
    ? typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? dateFromTehranDayKey(date)
      : new Date(date)
    : null;
  return (
    <Card className="flex flex-col gap-3 p-4">
      <h2 className="text-section text-text">{t("booking.summary")}</h2>
      <ul className="flex flex-col gap-2" aria-label={t("booking.runningServices")}>
        {items.map((item) => (
          <li key={item.serviceId} className="flex items-start justify-between gap-3 text-small">
            <span className="font-bold text-text">{item.serviceName}</span>
            <span className="text-end text-text-muted">
              {t("common.minutes", { count: formatNumber(item.durationMinutes) })}
              {" · "}
              {t("common.price", { amount: formatNumber(item.servicePrice) })}
            </span>
          </li>
        ))}
      </ul>
      <dl className="flex flex-col gap-2 border-t border-border pt-3 text-small">
        {displayDate && <div className="flex justify-between gap-3"><dt className="text-text-muted">{t("booking.dateLabel")}</dt><dd className="text-end text-text">{formatJalaliFullDate(displayDate)}</dd></div>}
        {slot && <div className="flex justify-between gap-3"><dt className="text-text-muted">{t("booking.timeLabel")}</dt><dd className="text-end text-text">{formatTime(slot.startsAt)}</dd></div>}
        {staff && <div className="flex justify-between gap-3"><dt className="text-text-muted">{t("booking.staffLabel")}</dt><dd className="text-end text-text">{staff.name}</dd></div>}
        <div className="flex justify-between gap-3"><dt className="text-text-muted">{t("booking.totalDuration")}</dt><dd className="text-end text-text">{t("common.minutes", { count: formatNumber(duration) })}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-text-muted">{t("booking.totalPrice")}</dt><dd className="text-end font-bold text-text">{t("common.price", { amount: formatNumber(price) })}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-text-muted">{t("booking.deposit")}</dt><dd className="text-end text-text">{t("common.price", { amount: formatNumber(deposit) })}</dd></div>
        {!booking || showVenueBalance(booking) ? <div className="flex justify-between gap-3"><dt className="text-text-muted">{t("booking.balance")}</dt><dd className="text-end text-text">{t("common.price", { amount: formatNumber(balance) })}</dd></div> : null}
      </dl>
    </Card>
  );
}

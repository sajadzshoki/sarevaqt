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
  const discount = Math.max(0, booking?.referralDiscountAmount ?? 0);
  const payableDeposit = Math.max(0, deposit - discount);
  const balance = booking?.balanceDueAtBusiness ?? items.reduce((total, item) => total + item.balanceDueAtBusiness, 0);
  const duration = booking?.totalDurationMinutes ?? items.reduce((total, item) => total + item.durationMinutes, 0);
  const displayDate = date
    ? typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? dateFromTehranDayKey(date)
      : new Date(date)
    : null;
  const timeStartsAt = slot?.startsAt ?? booking?.startsAt;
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
      {(displayDate || timeStartsAt) ? (
        <dl className="flex flex-col gap-2 rounded-md bg-surface-2 p-3 text-body">
          {displayDate && (
            <div className="flex items-center justify-between gap-3">
              <dt className="font-bold text-text">{t("booking.dateLabel")}</dt>
              <dd className="text-end text-section font-extrabold text-text">{formatJalaliFullDate(displayDate)}</dd>
            </div>
          )}
          {timeStartsAt && (
            <div className="flex items-center justify-between gap-3">
              <dt className="font-bold text-text">{t("booking.timeLabel")}</dt>
              <dd className="text-end text-section font-extrabold text-text">{formatTime(timeStartsAt)}</dd>
            </div>
          )}
        </dl>
      ) : null}
      <dl className="flex flex-col gap-2 border-t border-border pt-3 text-small">
        {staff && <div className="flex justify-between gap-3"><dt className="text-text-muted">{t("booking.staffLabel")}</dt><dd className="text-end text-text">{staff.name}</dd></div>}
        <div className="flex justify-between gap-3"><dt className="text-text-muted">{t("booking.totalDuration")}</dt><dd className="text-end text-text">{t("common.minutes", { count: formatNumber(duration) })}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-text-muted">{t("booking.totalPrice")}</dt><dd className="text-end font-bold text-text">{t("common.price", { amount: formatNumber(price) })}</dd></div>
        {discount > 0 ? (
          <>
            <div className="flex justify-between gap-3"><dt className="text-text-muted">{t("booking.deposit")}</dt><dd className="text-end text-text line-through">{t("common.price", { amount: formatNumber(deposit) })}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-text-muted">{t("booking.referralDiscount")}</dt><dd className="text-end font-bold text-success">−{t("common.price", { amount: formatNumber(discount) })}</dd></div>
          </>
        ) : null}
        {!booking || showVenueBalance(booking) ? <div className="flex justify-between gap-3"><dt className="text-text-muted">{t("booking.balance")}</dt><dd className="text-end text-text">{t("common.price", { amount: formatNumber(balance) })}</dd></div> : null}
      </dl>
      <div className="flex items-center justify-between gap-3 rounded-md border-t-2 border-primary bg-surface-2 px-3 py-2.5">
        <span className="text-body font-extrabold text-text">{discount > 0 ? t("booking.payableDeposit") : t("booking.deposit")}</span>
        <span className="text-end text-section font-extrabold text-primary-strong">{t("common.price", { amount: formatNumber(payableDeposit) })}</span>
      </div>
    </Card>
  );
}

import { Card } from "@/components/base/Card";
import { t } from "@/i18n";
import { formatNumber, formatTime } from "@/lib/format";
import { formatJalaliFullDate } from "@/lib/jalali";
import { depositForService } from "@/lib/booking";
import type { Booking, BookingSlot, Service, Staff } from "@/types/models";

interface BookingSummaryProps {
  service?: Service;
  date: Date | null;
  slot?: BookingSlot;
  staff?: Staff;
  booking?: Booking | null;
}

/** Read-only checkout summary; all money is integer Toman. */
export function BookingSummary({ service, date, slot, staff, booking }: BookingSummaryProps) {
  const price = booking?.servicePrice ?? service?.price;
  const deposit = booking?.depositAmount ?? (service ? depositForService(service) : 0);
  const balance = booking?.balanceDueAtBusiness ?? (price != null ? price - deposit : undefined);
  return (
    <Card className="flex flex-col gap-3 p-4">
      <h2 className="text-section text-text">{t("booking.summary")}</h2>
      <dl className="flex flex-col gap-2 text-small">
        <div className="flex justify-between gap-3">
          <dt className="text-text-muted">{t("booking.serviceLabel")}</dt>
          <dd className="text-end font-bold text-text">{service?.name ?? booking?.serviceName ?? t("common.notAvailable")}</dd>
        </div>
        {date && <div className="flex justify-between gap-3"><dt className="text-text-muted">{t("booking.dateLabel")}</dt><dd className="text-end text-text">{formatJalaliFullDate(date)}</dd></div>}
        {slot && <div className="flex justify-between gap-3"><dt className="text-text-muted">{t("booking.timeLabel")}</dt><dd className="text-end text-text">{formatTime(slot.startsAt)}</dd></div>}
        {staff && <div className="flex justify-between gap-3"><dt className="text-text-muted">{t("booking.staffLabel")}</dt><dd className="text-end text-text">{staff.name}</dd></div>}
        {price != null && <div className="flex justify-between gap-3"><dt className="text-text-muted">{t("booking.servicePrice")}</dt><dd className="text-end text-text">{t("common.price", { amount: formatNumber(price) })}</dd></div>}
        {deposit > 0 && <div className="flex justify-between gap-3"><dt className="text-text-muted">{t("booking.deposit")}</dt><dd className="text-end text-text">{t("common.price", { amount: formatNumber(deposit) })}</dd></div>}
        {balance != null && <div className="flex justify-between gap-3"><dt className="text-text-muted">{t("booking.balance")}</dt><dd className="text-end text-text">{t("common.price", { amount: formatNumber(balance) })}</dd></div>}
      </dl>
    </Card>
  );
}

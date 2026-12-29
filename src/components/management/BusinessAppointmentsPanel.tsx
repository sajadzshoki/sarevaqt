import { useEffect, useState } from "react";
import { IconCheck, IconClock, IconUsers, IconX } from "@tabler/icons-react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { DatePicker } from "@/components/base/DatePicker";
import { EmptyState } from "@/components/base/EmptyState";
import manageAppointmentsEmptyImage from "@/assets/media/empty-state/manage-appointments.png";
import { StatTile } from "@/components/base/StatTile";
import { StatusBadge } from "@/components/base/StatusBadge";
import { MANUAL_BOOKING_CREATED_EVENT } from "@/components/management/ManualBookingSheet";
import { ManagementPanel } from "@/components/management/ManagementPanel";
import {
  bookingCustomerName,
  bookingStatusLabel,
  bookingStatusTone,
} from "@/components/management/bookingPresentation";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { canMarkNoShow } from "@/lib/bookingOperations";
import { canActOnBooking } from "@/lib/businessAccess";
import { dateFromTehranDayKey, tehranDayKey } from "@/lib/booking";
import { formatJalaliDayMonth, formatNumber, formatTime } from "@/lib/format";
import { businessManagementService } from "@/services";
import type { Booking, BookingStatus, BusinessDetail } from "@/types/models";

/** Keep management's stored day keys while using the shared Date-valued picker. */
function pickerDate(key: string): Date | null {
  return key ? dateFromTehranDayKey(key) : null;
}

function pickerKey(value: Date | null): string {
  return value ? tehranDayKey(value) : "";
}

function AppointmentsContent({ business, reload }: { business: BusinessDetail; reload: () => void }) {
  const { session } = useSession();
  const serverTime = business.serverTime ?? new Date().toISOString();
  const today = tehranDayKey(serverTime);
  const [date, setDate] = useState(today);

  // The layout-level manual booking FAB (D141) announces new bookings so
  // this list refreshes without leaving the page.
  useEffect(() => {
    const handler = () => reload();
    window.addEventListener(MANUAL_BOOKING_CREATED_EVENT, handler);
    return () => window.removeEventListener(MANUAL_BOOKING_CREATED_EVENT, handler);
  }, [reload]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const bookings = (business.bookings ?? []) as Booking[];
  const todays = bookings.filter((booking) => tehranDayKey(booking.startsAt) === today);
  const visible = date ? bookings.filter((booking) => tehranDayKey(booking.startsAt) === date) : bookings;
  const actor = session.role === "staff" ? "staff" : "business";

  const changeStatus = async (booking: Booking, status: BookingStatus) => {
    setBusyId(booking.id);
    setError("");
    setMessage("");
    try {
      await businessManagementService.updateBookingStatus(business.id, booking.id, status);
      setMessage(t("manage.panel.statusUpdated"));
      reload();
    } catch {
      setError(t("appointments.actionError"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-4 gap-2">
        <StatTile icon={IconUsers} value={formatNumber(todays.length)} label={t("manage.today.total")} />
        <StatTile icon={IconClock} tone="info" value={formatNumber(todays.filter((item) => ["checkout", "confirmed", "in_progress"].includes(item.status)).length)} label={t("manage.today.pending")} />
        <StatTile icon={IconCheck} tone="success" value={formatNumber(todays.filter((item) => item.status === "completed").length)} label={t("manage.today.completed")} />
        <StatTile icon={IconX} tone="danger" value={formatNumber(todays.filter((item) => item.status === "cancelled" || item.status === "no_show").length)} label={t("manage.today.cancelled")} />
      </div>
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-0 flex-1">
            <DatePicker label={t("manage.panel.date")} value={pickerDate(date)} onChange={(value) => setDate(pickerKey(value))} clearable />
          </div>
          <Button variant="soft" size="sm" onClick={() => setDate("")}>{t("manage.panel.allDates")}</Button>
        </div>
        <Button variant="soft" size="sm" onClick={() => setDate(today)}>{t("manage.panel.today")}</Button>
      </Card>
      {message ? <p role="status" className="text-small text-success">{message}</p> : null}
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
      {visible.length === 0 ? <EmptyState image={manageAppointmentsEmptyImage} message={t("manage.panel.emptyAppointments")} /> : (
        <ul className="flex flex-col gap-2" aria-label={t("manage.panel.appointmentsTitle")}>
          {visible.map((booking) => {
            const allowed = canActOnBooking(business, session, booking, actor);
            return (
              <li key={booking.id}>
                <Card className="flex flex-col gap-3 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate text-body font-bold text-text">{bookingCustomerName(booking)}</h2>
                      <p className="mt-1 text-small text-text-muted">
                        {booking.serviceName} · {formatTime(booking.startsAt)} · {formatJalaliDayMonth(booking.startsAt)}
                      </p>
                      {booking.staffId ? <p className="mt-1 text-small text-text-muted">{booking.staffId}</p> : null}
                    </div>
                    <StatusBadge tone={bookingStatusTone(booking.status)}>{bookingStatusLabel(booking.status)}</StatusBadge>
                  </div>
                  {booking.refundedAmount ? <p className="text-small text-text-muted">{t("appointments.refunded", { amount: formatNumber(booking.refundedAmount) })}</p> : null}
                  {allowed && (booking.status === "confirmed" || booking.status === "in_progress") ? (
                    <div className="flex flex-wrap gap-2">
                      {booking.status === "confirmed" ? <Button size="sm" onClick={() => changeStatus(booking, "in_progress")} disabled={busyId === booking.id}>{t("manage.panel.start")}</Button> : null}
                      {booking.status === "in_progress" ? <Button size="sm" onClick={() => changeStatus(booking, "completed")} disabled={busyId === booking.id}>{t("manage.panel.complete")}</Button> : null}
                      <Button variant="soft" size="sm" onClick={() => changeStatus(booking, "cancelled")} disabled={busyId === booking.id}>{t("appointments.cancel")}</Button>
                      {booking.status === "confirmed" && canMarkNoShow(booking, serverTime) ? (
                        <Button variant="soft" size="sm" onClick={() => changeStatus(booking, "no_show")} disabled={busyId === booking.id}>{t("manage.panel.noShow")}</Button>
                      ) : null}
                    </div>
                  ) : null}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function BusinessAppointmentsPanel({ businessId, onBack }: { businessId: string; onBack: () => void }) {
  const { session } = useSession();
  if (session.role !== "business" && session.role !== "admin" && session.role !== "staff") {
    return <p role="alert" className="text-small text-danger">{t("manage.panel.forbidden")}</p>;
  }
  return (
    <ManagementPanel businessId={businessId} title={t("manage.panel.appointmentsTitle")} description={t("manage.panel.appointmentsDescription")} onBack={onBack}>
      {(business, _onSaved, reload) => (business.mode ?? "booking") === "showcase" ? (
        <p className="text-small text-text-muted">{t("manage.panel.showcaseHidden")}</p>
      ) : <AppointmentsContent business={business} reload={reload} />}
    </ManagementPanel>
  );
}

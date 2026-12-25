import { useState } from "react";
import { bookingCustomerName, bookingStatusLabel } from "@/components/management/bookingPresentation";
import { AdminSection } from "@/components/admin/AdminSection";
import { AdminState } from "@/components/admin/AdminState";
import { AdminCell, AdminTable } from "@/components/admin/AdminTable";
import { Button } from "@/components/base/Button";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { formatJalaliDayMonth, formatNumber, formatTime } from "@/lib/format";
import { adminService } from "@/services";
import type { Booking, BookingStatus } from "@/types/models";

const statuses: BookingStatus[] = ["checkout", "confirmed", "in_progress", "completed", "cancelled", "no_show"];

function BookingRow({ booking, onSaved }: { booking: Booking; onSaved: () => void }) {
  const [status, setStatus] = useState<BookingStatus>(booking.status);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  const save = async () => {
    setSaving(true);
    setError(false);
    try {
      await adminService.updateBookingStatus(booking.businessId, booking.id, status);
      onSaved();
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <tr>
      <AdminCell>{booking.id}</AdminCell>
      <AdminCell>{booking.businessName}</AdminCell>
      <AdminCell>{bookingCustomerName(booking)}</AdminCell>
      <AdminCell>{formatJalaliDayMonth(booking.startsAt)} · {formatTime(booking.startsAt)}</AdminCell>
      <AdminCell>{formatNumber(booking.depositAmount)}</AdminCell>
      <AdminCell>{formatNumber(booking.paidTotal)}</AdminCell>
      <AdminCell>
        <select aria-label={t("admin.common.status")} className="ui-field w-full" value={status} onChange={(event) => setStatus(event.target.value as BookingStatus)}>
          {statuses.map((item) => <option key={item} value={item}>{bookingStatusLabel(item)}</option>)}
        </select>
      </AdminCell>
      <AdminCell>
        <Button size="sm" onClick={() => void save()} disabled={saving}>{saving ? t("common.loading") : t("admin.bookings.save")}</Button>
        {error ? <p role="alert" className="mt-2 text-danger">{t("admin.common.error")}</p> : null}
      </AdminCell>
    </tr>
  );
}

export function AdminBookings() {
  const resource = useAdminData("bookings", () => adminService.getBookings());
  return (
    <AdminSection title={t("admin.bookings.title")} description={t("admin.bookings.description")}>
      <AdminState resource={resource} isEmpty={(items) => items.length === 0}>
        {(items, reload) => (
          <AdminTable headers={[t("admin.common.booking"), t("admin.common.business"), t("admin.bookings.customer"), t("admin.bookings.startsAt"), t("admin.bookings.deposit"), t("admin.bookings.paid"), t("admin.common.status"), t("admin.common.actions")]}>
            {items.map((booking) => <BookingRow key={booking.id} booking={booking} onSaved={reload} />)}
          </AdminTable>
        )}
      </AdminState>
    </AdminSection>
  );
}

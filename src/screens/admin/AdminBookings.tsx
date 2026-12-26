import { useState } from "react";
import { bookingCustomerName, bookingStatusLabel } from "@/components/management/bookingPresentation";
import { AdminSection } from "@/components/admin/AdminSection";
import { AdminState } from "@/components/admin/AdminState";
import { AdminCell, AdminTable } from "@/components/admin/AdminTable";
import { Button } from "@/components/base/Button";
import { Input } from "@/components/base/Input";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { formatJalaliDayMonth, formatNumber, formatTime } from "@/lib/format";
import { tehranDateTimeToIso } from "@/lib/bookingOperations";
import { adminService } from "@/services";
import type { Booking, BookingStatus, BusinessDetail } from "@/types/models";

const statuses: BookingStatus[] = ["checkout", "confirmed", "in_progress", "completed", "cancelled", "no_show"];

function BookingRow({ booking, businesses, onSaved }: { booking: Booking; businesses: BusinessDetail[]; onSaved: () => void }) {
  const [status, setStatus] = useState<BookingStatus>(booking.status);
  const [startsAt, setStartsAt] = useState(booking.startsAt.slice(0, 16));
  const [customerName, setCustomerName] = useState(booking.customerName ?? booking.customerId);
  const [customerPhone, setCustomerPhone] = useState(booking.customerPhone ?? "");
  const [staffId, setStaffId] = useState(booking.staffId ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const business = businesses.find((item) => item.id === booking.businessId);

  const save = async () => {
    setSaving(true);
    setError(false);
    try {
      await adminService.updateBooking(booking.businessId, booking.id, {
        startsAt: tehranDateTimeToIso(startsAt.slice(0, 10), startsAt.slice(11, 16)),
        customerName,
        customerPhone: customerPhone.trim() || null,
        staffId: staffId || null,
        status,
      });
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
        <div className="flex min-w-64 flex-col gap-2">
          <details>
            <summary className="cursor-pointer text-small font-bold text-primary">{t("admin.bookings.editHint")}</summary>
            <div className="mt-2 flex flex-col gap-2">
              <Input label={t("admin.bookings.startsAt")} type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} dir="ltr" />
              <Input label={t("admin.bookings.customerName")} value={customerName} onChange={(event) => setCustomerName(event.target.value)} />
              <Input label={t("admin.bookings.customerPhone")} value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} dir="ltr" />
              <label className="flex flex-col gap-1 text-small text-text-muted">
                {t("admin.bookings.staff")}
                <select aria-label={t("admin.bookings.staff")} className="ui-field" value={staffId} onChange={(event) => setStaffId(event.target.value)}>
                  <option value="">{t("admin.bookings.anyStaff")}</option>
                  {(business?.staff ?? []).filter((member) => member.active).map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
                </select>
              </label>
            </div>
          </details>
          <Button size="sm" onClick={() => void save()} disabled={saving}>{saving ? t("common.loading") : t("admin.bookings.save")}</Button>
          {error ? <p role="alert" className="mt-2 text-danger">{t("admin.common.error")}</p> : null}
        </div>
      </AdminCell>
    </tr>
  );
}

export function AdminBookings() {
  const resource = useAdminData("bookings", () => Promise.all([adminService.getBookings(), adminService.getBusinesses()]));
  return (
    <AdminSection title={t("admin.bookings.title")} description={t("admin.bookings.description")}>
      <AdminState resource={resource} isEmpty={([items]) => items.length === 0}>
        {([items, businesses], reload) => (
          <AdminTable headers={[t("admin.common.booking"), t("admin.common.business"), t("admin.bookings.customer"), t("admin.bookings.startsAt"), t("admin.bookings.deposit"), t("admin.bookings.paid"), t("admin.common.status"), t("admin.common.actions")]}>
            {items.map((booking) => <BookingRow key={booking.id} booking={booking} businesses={businesses} onSaved={reload} />)}
          </AdminTable>
        )}
      </AdminState>
    </AdminSection>
  );
}

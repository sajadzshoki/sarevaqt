import { useState } from "react";
import { IconCheck, IconClock, IconUsers, IconX } from "@tabler/icons-react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { DatePicker } from "@/components/base/DatePicker";
import { Dialog } from "@/components/base/Dialog";
import { EmptyState } from "@/components/base/EmptyState";
import manageAppointmentsEmptyImage from "@/assets/media/empty-state/manage-appointments.png";
import { Input } from "@/components/base/Input";
import { Select } from "@/components/base/Select";
import { StatTile } from "@/components/base/StatTile";
import { StatusBadge } from "@/components/base/StatusBadge";
import { ManagementPanel } from "@/components/management/ManagementPanel";
import {
  bookingCustomerName,
  bookingStatusLabel,
  bookingStatusTone,
} from "@/components/management/bookingPresentation";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { canMarkNoShow, tehranDateTimeToIso } from "@/lib/bookingOperations";
import { canActOnBooking } from "@/lib/businessAccess";
import { capableStaffForServices, dateFromTehranDayKey, isBookableService, tehranDayKey } from "@/lib/booking";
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

function ManualBookingForm({
  business,
  open,
  onOpenChange,
  onCreated,
}: {
  business: BusinessDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}) {
  const { session } = useSession();
  const staffOnly = session.role === "staff";
  const initialService = business.services.find(isBookableService);
  const initialStaff = staffOnly && initialService
    ? capableStaffForServices(business, [initialService])[0]
    : undefined;
  const [serviceId, setServiceId] = useState(initialService?.id ?? "");
  const [staffId, setStaffId] = useState(staffOnly ? initialStaff?.id ?? "" : "any");
  const [date, setDate] = useState(tehranDayKey(business.serverTime ?? new Date()));
  const [time, setTime] = useState("10:00");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const service = business.services.find((item) => item.id === serviceId);
  const staff = capableStaffForServices(business, service ? [service] : []);

  const changeService = (value: string) => {
    setServiceId(value);
    const nextService = business.services.find((item) => item.id === value);
    const capable = capableStaffForServices(business, nextService ? [nextService] : []);
    setStaffId(staffOnly ? capable[0]?.id ?? "" : "any");
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const startsAt = tehranDateTimeToIso(date, time);
      await businessManagementService.createManualBooking(business.id, {
        customerName,
        customerPhone: customerPhone.trim() || undefined,
        serviceIds: serviceId ? [serviceId] : [],
        startsAt,
        staffId: staffId && staffId !== "any" ? staffId : undefined,
      });
      setCustomerName("");
      setCustomerPhone("");
      onCreated();
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      setError(code === "booking:slot_unavailable"
        ? t("manage.panel.slotUnavailable")
        : code === "booking:entitlement_limit"
          ? t("manage.panel.entitlementLimit")
          : t("appointments.actionError"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={t("manage.panel.manualBooking")} description={t("manage.panel.manualBookingDescription")}>
      <div className="flex flex-col gap-3">
        <Input label={t("manage.panel.customerName")} value={customerName} onChange={(event) => setCustomerName(event.target.value)} />
        <Input
          label={t("manage.panel.phoneOptional")}
          value={customerPhone}
          onChange={(event) => setCustomerPhone(event.target.value)}
          dir="ltr"
          helperText={t("manage.panel.manualBookingPhoneHint")}
        />
        <Select
          label={t("manage.panel.service")}
          value={serviceId || null}
          options={business.services.filter(isBookableService).map((item) => ({ value: item.id, label: item.name }))}
          onChange={changeService}
        />
        <div className="grid grid-cols-2 gap-3">
          <DatePicker label={t("manage.panel.date")} value={pickerDate(date)} onChange={(value) => setDate(pickerKey(value))} />
          <Input label={t("manage.panel.startTime")} type="time" value={time} onChange={(event) => setTime(event.target.value)} />
        </div>
        <Select
          label={t("manage.panel.staff")}
          value={staffId || null}
          options={[
            ...(!staffOnly ? [{ value: "any", label: t("manage.panel.anyStaff") }] : []),
            ...staff.map((item) => ({ value: item.id, label: item.name })),
          ]}
          onChange={setStaffId}
        />
        {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
        <div className="flex gap-2">
          <Button onClick={save} disabled={saving || !serviceId || !customerName.trim()}>
            {saving ? t("common.loading") : t("manage.panel.manualBooking")}
          </Button>
          <Button variant="soft" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
        </div>
      </div>
    </Dialog>
  );
}

function AppointmentsContent({ business, reload }: { business: BusinessDetail; reload: () => void }) {
  const { session } = useSession();
  const serverTime = business.serverTime ?? new Date().toISOString();
  const today = tehranDayKey(serverTime);
  const [date, setDate] = useState(today);
  const [manualOpen, setManualOpen] = useState(false);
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
          <Button size="sm" onClick={() => setManualOpen(true)}>{t("manage.panel.manualBooking")}</Button>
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
      <ManualBookingForm
        business={business}
        open={manualOpen}
        onOpenChange={setManualOpen}
        onCreated={() => {
          setManualOpen(false);
          setMessage(t("manage.panel.bookingCreated"));
          reload();
        }}
      />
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

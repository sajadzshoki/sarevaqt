import {
  IconArrowRight,
  IconChevronLeft,
  IconPhone,
  IconPlus,
  IconRefresh,
  IconSend,
  IconX,
} from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { bookingStatusLabel, bookingStatusTone } from "@/components/management/bookingPresentation";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { EmptyState } from "@/components/base/EmptyState";
import { ErrorState } from "@/components/base/ErrorState";
import { Input } from "@/components/base/Input";
import { StatusBadge } from "@/components/base/StatusBadge";
import { ManagementPanel } from "@/components/management/ManagementPanel";
import { ServiceSelectionCards } from "@/components/management/ServiceSelectionCards";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { formatDigits, formatJalaliDayMonth, formatNumber, formatTime } from "@/lib/format";
import { businessManagementService, staffInvitationService } from "@/services";
import type { Booking, BusinessDetail, Staff, StaffInvitation } from "@/types/models";

function staffStatus(staff: Staff) {
  if (staff.status) return t(`manage.staffStatus.${staff.status}`);
  return t(staff.active ? "manage.panel.active" : "manage.panel.inactive");
}

function StaffForm({ business, onSaved }: { business: BusinessDetail; onSaved: (detail: BusinessDetail) => void }) {
  const navigate = useNavigate();
  const allServiceIds = business.services.filter((service) => service.active !== false).map((service) => service.id);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [serviceIds, setServiceIds] = useState<string[]>(allServiceIds);
  const [active, setActive] = useState(true);
  const [invitation, setInvitation] = useState<StaffInvitation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [staffBookings, setStaffBookings] = useState<Booking[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(false);
  const [detailsRevision, setDetailsRevision] = useState(0);
  const selectedStaff = (business.staff ?? []).find((member) => member.id === selectedStaffId) ?? null;

  const reset = () => {
    setEditingId(null);
    setName("");
    setPhone("");
    setServiceIds(allServiceIds);
    setActive(true);
    setError("");
  };

  const closeForm = () => {
    setFormOpen(false);
    reset();
  };

  const clearDetails = () => {
    setStaffBookings([]);
    setDetailsError(false);
    setDetailsLoading(false);
  };

  const closeDetails = () => {
    setSelectedStaffId(null);
    clearDetails();
  };

  const retryDetails = () => {
    setDetailsError(false);
    setDetailsLoading(true);
    setDetailsRevision((value) => value + 1);
  };

  const startAdd = () => {
    clearDetails();
    setSelectedStaffId(null);
    setInvitation(null);
    setSaved(false);
    reset();
    setFormOpen(true);
  };

  const edit = (staff: Staff) => {
    clearDetails();
    setFormOpen(true);
    setSelectedStaffId(null);
    setEditingId(staff.id);
    setName(staff.name);
    setPhone(staff.phone ?? "");
    setServiceIds(staff.serviceIds ?? allServiceIds);
    setActive(staff.active);
    setInvitation(null);
    setSaved(false);
    setError("");
  };

  const openDetails = (staff: Staff) => {
    clearDetails();
    setDetailsLoading(true);
    setFormOpen(false);
    setSelectedStaffId(staff.id);
    setInvitation(null);
    setSaved(false);
    setError("");
  };

  const toggleService = (serviceId: string) => {
    setServiceIds((current) => current.includes(serviceId)
      ? current.filter((id) => id !== serviceId)
      : [...current, serviceId]);
    setSaved(false);
  };

  const save = async () => {
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      if (editingId) {
        const staff = (business.staff ?? []).find((member) => member.id === editingId);
        const detail = await businessManagementService.saveStaff(business.id, {
          id: editingId,
          name,
          userId: staff?.userId,
          serviceIds,
          active: staff?.status && staff.status !== "active" ? false : active,
        });
        onSaved(detail);
        setSaved(true);
        closeForm();
        return;
      }
      const result = await staffInvitationService.invite({ businessId: business.id, name, phone, serviceIds });
      onSaved(result.business);
      setInvitation(result.invitation);
      setSaved(true);
      closeForm();
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      setError(t(code === "business:invalid_phone" ? "manage.panel.invalidPhone" : "manage.panel.invitationError"));
    } finally {
      setBusy(false);
    }
  };

  const resend = async (staff: Staff) => {
    setBusy(true);
    setError("");
    try {
      const result = await staffInvitationService.resend(business.id, staff.id);
      onSaved(result.business);
      setInvitation(result.invitation);
      setSaved(true);
    } catch {
      setError(t("manage.panel.invitationError"));
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (staff: Staff) => {
    setBusy(true);
    setError("");
    try {
      const detail = await staffInvitationService.cancel(business.id, staff.id);
      onSaved(detail);
      setInvitation(null);
      setSaved(true);
    } catch {
      setError(t("manage.panel.invitationError"));
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (staff: Staff) => {
    setBusy(true);
    setError("");
    try {
      const detail = await businessManagementService.saveStaff(business.id, {
        id: staff.id,
        name: staff.name,
        userId: staff.userId,
        serviceIds: staff.serviceIds ?? allServiceIds,
        active: !staff.active,
      });
      onSaved(detail);
      setSaved(true);
    } catch {
      setError(t("manage.panel.error"));
    } finally {
      setBusy(false);
    }
  };

  const openInvitation = (item: StaffInvitation) => {
    navigate(`/staff/invitations?${new URLSearchParams({ requestId: item.requestId }).toString()}`);
  };

  useEffect(() => {
    if (!selectedStaffId) return;
    let activeRequest = true;
    Promise.resolve()
      .then(() => businessManagementService.getAppointments(business.id))
      .then((items) => {
        if (activeRequest) setStaffBookings(items.filter((item) => item.staffId === selectedStaffId));
      })
      .catch(() => { if (activeRequest) setDetailsError(true); })
      .finally(() => { if (activeRequest) setDetailsLoading(false); });
    return () => { activeRequest = false; };
  }, [business.id, selectedStaffId, detailsRevision]);

  const pending = selectedStaff?.status === "invited" || selectedStaff?.status === "rejected" || selectedStaff?.status === "cancelled";
  const income = staffBookings
    .filter((booking) => booking.status !== "cancelled" && booking.status !== "no_show")
    .reduce((total, booking) => total + (booking.paidTotal ?? 0), 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-section text-text">
            {t(formOpen ? editingId ? "manage.panel.editStaff" : "manage.panel.newStaff" : selectedStaff ? "manage.panel.staffDetails" : "manage.panel.staffTitle")}
          </h2>
          {!formOpen && !selectedStaff ? <p className="mt-1 text-small text-text-muted">{t("manage.panel.staffDescription")}</p> : null}
        </div>
        {!formOpen && !selectedStaff ? (
          <Button size="sm" iconStart={<IconPlus className="icon-sm" aria-hidden="true" />} onClick={startAdd}>
            {t("manage.panel.addStaff")}
          </Button>
        ) : null}
      </div>

      {invitation ? (
        <Card className="flex flex-col gap-3 border-primary p-4" aria-live="polite">
          <h3 className="text-section text-text">{t("manage.panel.mockSmsTitle")}</h3>
          <p className="text-small text-text-muted">
            {t("manage.panel.mockSms", { phone: invitation.phone, code: formatDigits(invitation.demoCode ?? "") })}
          </p>
          <Button variant="soft" size="sm" onClick={() => openInvitation(invitation)} iconStart={<IconSend className="icon-sm" aria-hidden="true" />}>
            {t("manage.panel.openInvitation")}
          </Button>
        </Card>
      ) : null}
      {saved ? <p role="status" className="text-small text-success">{t("manage.panel.saved")}</p> : null}
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}

      {formOpen ? (
        <>
          <Card className="flex flex-col gap-3 p-4">
            <Input
              label={t("manage.panel.staffName")}
              placeholder={t("inputExamples.staffName")}
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoFocus={!editingId}
            />
            <Input
              label={t("manage.panel.staffPhone")}
              placeholder={t("inputExamples.mobile")}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              dir="ltr"
              inputMode="tel"
              autoComplete="tel"
              disabled={Boolean(editingId)}
              helperText={editingId ? t("manage.panel.staffPhoneLocked") : t("manage.panel.staffPhoneHint")}
            />
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-small text-text-muted">{t("manage.panel.capabilities")}</legend>
              {allServiceIds.length ? (
                <ServiceSelectionCards
                  services={business.services.filter((service) => service.active !== false)}
                  selected={serviceIds}
                  onToggle={toggleService}
                  disabled={busy}
                />
              ) : <EmptyState message={t("frontend.business.emptyServices")} />}
            </fieldset>
            <p className="text-small text-text-muted">{t("manage.panel.ownBookingsOnly")}</p>
            {editingId ? (
              <label className="flex items-center gap-2 text-small text-text">
                <input type="checkbox" checked={active} disabled={busy} onChange={(event) => setActive(event.target.checked)} />
                {t("manage.panel.active")}
              </label>
            ) : null}
            <div className="flex gap-2">
              <Button onClick={() => void save()} disabled={busy || !name.trim() || (!editingId && !phone.trim())}>
                {busy ? t("common.loading") : t(editingId ? "common.save" : "manage.panel.sendInvitation")}
              </Button>
              {editingId ? <Button variant="soft" onClick={closeForm}>{t("common.cancel")}</Button> : null}
            </div>
          </Card>
          <Button variant="soft" size="sm" onClick={closeForm} iconStart={<IconArrowRight className="icon-sm" aria-hidden="true" />}>
            {t("manage.panel.backToStaff")}
          </Button>
        </>
      ) : selectedStaff ? (
        <>
          <Button variant="soft" size="sm" onClick={closeDetails} iconStart={<IconArrowRight className="icon-sm" aria-hidden="true" />}>
            {t("manage.panel.backToStaff")}
          </Button>
          <Card className="flex flex-col gap-4 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-section text-text">{selectedStaff.name}</h3>
                <p dir="ltr" className="mt-1 flex items-center gap-1 text-start text-small text-text-muted">
                  <IconPhone className="icon-sm" aria-hidden="true" />
                  {selectedStaff.phone || t("manage.panel.phoneUnavailable")}
                </p>
              </div>
              <StatusBadge tone={selectedStaff.active && !pending ? "success" : pending && selectedStaff.status === "invited" ? "info" : "danger"}>
                {staffStatus(selectedStaff)}
              </StatusBadge>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-surface-2 p-3">
                <p className="text-small text-text-muted">{t("manage.panel.bookings")}</p>
                <p className="mt-1 text-figure font-bold text-text">{formatNumber(staffBookings.length)}</p>
              </div>
              <div className="rounded-lg bg-surface-2 p-3">
                <p className="text-small text-text-muted">{t("manage.panel.income")}</p>
                <p className="mt-1 text-body font-bold text-text">{formatNumber(income)} {t("common.currency")}</p>
                <p className="mt-1 text-small text-text-muted">{t("manage.panel.incomeHint")}</p>
              </div>
            </div>
            <div>
              <h4 className="text-body font-bold text-text">{t("manage.panel.staffDetails")}</h4>
              <div className="mt-2 flex flex-wrap gap-1" aria-label={t("manage.panel.capabilities")}>
                {(selectedStaff.serviceIds ?? allServiceIds).map((serviceId) => {
                  const service = business.services.find((item) => item.id === serviceId);
                  return service ? <span key={serviceId} className="rounded-full bg-surface-2 px-2 py-1 text-small text-text">{service.name}</span> : null;
                })}
              </div>
              <p className="mt-2 text-small text-text-muted">{t("manage.panel.ownBookingsOnly")}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="soft" size="sm" disabled={busy} onClick={() => edit(selectedStaff)}>{t("manage.panel.edit")}</Button>
              {pending ? (
                <>
                  <Button variant="soft" size="sm" disabled={busy} onClick={() => void resend(selectedStaff)} iconStart={<IconRefresh className="icon-sm" aria-hidden="true" />}>
                    {t("manage.panel.resendInvitation")}
                  </Button>
                  {selectedStaff.status !== "cancelled" ? (
                    <Button variant="soft" size="sm" disabled={busy} onClick={() => void cancel(selectedStaff)} iconStart={<IconX className="icon-sm" aria-hidden="true" />}>
                      {t("manage.panel.cancelInvitation")}
                    </Button>
                  ) : null}
                </>
              ) : (
                <Button variant="soft" size="sm" disabled={busy} onClick={() => void toggleActive(selectedStaff)}>
                  {t(selectedStaff.active ? "manage.panel.deactivate" : "manage.panel.activate")}
                </Button>
              )}
            </div>
          </Card>
          <Card className="flex flex-col gap-3 p-4">
            <h3 className="text-section text-text">{t("manage.panel.bookings")}</h3>
            {detailsLoading ? <p role="status" className="text-small text-text-muted">{t("common.loading")}</p> : null}
            {detailsError ? <ErrorState message={t("common.error")} retryLabel={t("common.retry")} onRetry={retryDetails} /> : null}
            {!detailsLoading && !detailsError && staffBookings.length === 0 ? <EmptyState message={t("manage.panel.emptyAppointments")} /> : null}
            {!detailsLoading && !detailsError && staffBookings.length ? (
              <ul className="flex flex-col gap-2">
                {staffBookings.map((booking) => (
                  <li key={booking.id} className="rounded-lg bg-surface-2 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-body font-bold text-text">{booking.customerName ?? booking.customerId ?? t("manage.panel.customer")}</p>
                        <p className="mt-1 text-small text-text-muted">{booking.serviceName}</p>
                      </div>
                      <StatusBadge tone={bookingStatusTone(booking.status)}>{bookingStatusLabel(booking.status)}</StatusBadge>
                    </div>
                    <p className="mt-2 text-small text-text-muted">{formatJalaliDayMonth(booking.startsAt)} · {formatTime(booking.startsAt)}</p>
                  </li>
                ))}
              </ul>
            ) : null}
          </Card>
        </>
      ) : (business.staff ?? []).length === 0 ? <EmptyState message={t("frontend.business.emptyStaff")} /> : (
        <ul className="flex flex-col gap-3" aria-label={t("manage.panel.staffTitle")}>
          {(business.staff ?? []).map((staff) => {
            const staffPending = staff.status === "invited" || staff.status === "rejected" || staff.status === "cancelled";
            const services = staff.serviceIds ?? allServiceIds;
            return (
              <li key={staff.id}>
                <button
                  type="button"
                  aria-label={t("manage.panel.viewStaff", { name: staff.name })}
                  onClick={() => openDetails(staff)}
                  className="block w-full text-start focus-ring"
                >
                  <Card className="flex flex-col gap-3 p-4 transition-motion hover:-translate-y-0.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-section text-text">{staff.name}</h3>
                        <p dir="ltr" className="mt-1 flex items-center gap-1 text-start text-small text-text-muted">
                          <IconPhone className="icon-sm" aria-hidden="true" />
                          {staff.phone || t("manage.panel.phoneUnavailable")}
                        </p>
                      </div>
                      <StatusBadge tone={staff.active && !staffPending ? "success" : staffPending && staff.status === "invited" ? "info" : "danger"}>
                        {staffStatus(staff)}
                      </StatusBadge>
                    </div>
                    <div className="flex flex-wrap gap-1" aria-label={t("manage.panel.capabilities")}>
                      {services.map((serviceId) => {
                        const service = business.services.find((item) => item.id === serviceId);
                        return service ? <span key={serviceId} className="rounded-full bg-surface-2 px-2 py-1 text-small text-text">{service.name}</span> : null;
                      })}
                    </div>
                    <span className="flex items-center justify-between text-small font-bold text-primary">
                      {t("manage.panel.viewStaff", { name: staff.name })}
                      <IconChevronLeft className="icon-md" aria-hidden="true" />
                    </span>
                  </Card>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function BusinessStaffPanel({ businessId, onBack }: { businessId: string; onBack: () => void }) {
  const { session } = useSession();
  if (session.role !== "business" && session.role !== "admin") {
    return <p role="alert" className="text-small text-danger">{t("manage.panel.forbidden")}</p>;
  }
  return (
    <ManagementPanel businessId={businessId} title={t("manage.panel.staffTitle")} description={t("manage.panel.staffDescription")} onBack={onBack}>
      {(business, onSaved) => <StaffForm key={business.id} business={business} onSaved={onSaved} />}
    </ManagementPanel>
  );
}

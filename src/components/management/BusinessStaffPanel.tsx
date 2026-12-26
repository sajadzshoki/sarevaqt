import { IconRefresh, IconSend, IconX } from "@tabler/icons-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { EmptyState } from "@/components/base/EmptyState";
import { Input } from "@/components/base/Input";
import { StatusBadge } from "@/components/base/StatusBadge";
import { ManagementPanel } from "@/components/management/ManagementPanel";
import { ServiceSelectionCards } from "@/components/management/ServiceSelectionCards";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { formatDigits } from "@/lib/format";
import { businessManagementService, staffInvitationService } from "@/services";
import type { BusinessDetail, Staff, StaffInvitation } from "@/types/models";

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

  const reset = () => {
    setEditingId(null);
    setName("");
    setPhone("");
    setServiceIds(allServiceIds);
    setActive(true);
    setError("");
  };

  const edit = (staff: Staff) => {
    setEditingId(staff.id);
    setName(staff.name);
    setPhone(staff.phone ?? "");
    setServiceIds(staff.serviceIds ?? allServiceIds);
    setActive(staff.active);
    setInvitation(null);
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
        reset();
        return;
      }
      const result = await staffInvitationService.invite({ businessId: business.id, name, phone, serviceIds });
      onSaved(result.business);
      setInvitation(result.invitation);
      setSaved(true);
      reset();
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

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3 p-4">
        <h2 className="text-section text-text">{t(editingId ? "manage.panel.editStaff" : "manage.panel.newStaff")}</h2>
        <Input label={t("manage.panel.staffName")} value={name} onChange={(event) => setName(event.target.value)} />
        <Input
          label={t("manage.panel.staffPhone")}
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
        {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
        {saved ? <p role="status" className="text-small text-success">{t("manage.panel.saved")}</p> : null}
        <div className="flex gap-2">
          <Button onClick={() => void save()} disabled={busy || !name.trim() || (!editingId && !phone.trim())}>
            {busy ? t("common.loading") : t(editingId ? "common.save" : "manage.panel.sendInvitation")}
          </Button>
          {editingId ? <Button variant="soft" onClick={reset}>{t("common.cancel")}</Button> : null}
        </div>
      </Card>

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

      {(business.staff ?? []).length === 0 ? <EmptyState message={t("frontend.business.emptyStaff")} /> : (
        <ul className="flex flex-col gap-3" aria-label={t("manage.panel.staffTitle")}>
          {(business.staff ?? []).map((staff) => {
            const pending = staff.status === "invited" || staff.status === "rejected" || staff.status === "cancelled";
            const services = staff.serviceIds ?? allServiceIds;
            return (
              <li key={staff.id}>
                <Card className="flex flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-section text-text">{staff.name}</h3>
                      {staff.phone ? <p dir="ltr" className="mt-1 text-start text-small text-text-muted">{staff.phone}</p> : null}
                    </div>
                    <StatusBadge tone={staff.active && !pending ? "success" : pending && staff.status === "invited" ? "info" : "danger"}>
                      {staffStatus(staff)}
                    </StatusBadge>
                  </div>
                  <div className="flex flex-wrap gap-1" aria-label={t("manage.panel.capabilities")}>
                    {services.map((serviceId) => {
                      const service = business.services.find((item) => item.id === serviceId);
                      return service ? <span key={serviceId} className="rounded-full bg-surface-2 px-2 py-1 text-small text-text">{service.name}</span> : null;
                    })}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="soft" size="sm" disabled={busy} onClick={() => edit(staff)}>{t("manage.panel.edit")}</Button>
                    {pending ? (
                      <>
                        <Button variant="soft" size="sm" disabled={busy} onClick={() => void resend(staff)} iconStart={<IconRefresh className="icon-sm" aria-hidden="true" />}>
                          {t("manage.panel.resendInvitation")}
                        </Button>
                        {staff.status !== "cancelled" ? (
                          <Button variant="soft" size="sm" disabled={busy} onClick={() => void cancel(staff)} iconStart={<IconX className="icon-sm" aria-hidden="true" />}>
                            {t("manage.panel.cancelInvitation")}
                          </Button>
                        ) : null}
                      </>
                    ) : (
                      <Button variant="soft" size="sm" disabled={busy} onClick={() => void toggleActive(staff)}>
                        {t(staff.active ? "manage.panel.deactivate" : "manage.panel.activate")}
                      </Button>
                    )}
                  </div>
                </Card>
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

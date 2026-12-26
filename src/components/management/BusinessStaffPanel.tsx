import { useState } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { EmptyState } from "@/components/base/EmptyState";
import { Input } from "@/components/base/Input";
import { ListRow } from "@/components/base/ListRow";
import { StatusBadge } from "@/components/base/StatusBadge";
import { ManagementPanel } from "@/components/management/ManagementPanel";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { businessManagementService } from "@/services";
import type { BusinessDetail, Staff } from "@/types/models";

function StaffForm({ business, onSaved }: { business: BusinessDetail; onSaved: (detail: BusinessDetail) => void }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [userId, setUserId] = useState("");
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const reset = () => {
    setEditingId(null);
    setName("");
    setUserId("");
    setServiceIds([]);
    setActive(true);
    setError("");
  };

  const edit = (staff: Staff) => {
    setEditingId(staff.id);
    setName(staff.name);
    setUserId(staff.userId ?? "");
    setServiceIds(staff.serviceIds ?? business.services.map((service) => service.id));
    setActive(staff.active);
    setError("");
  };

  const toggleService = (serviceId: string) => {
    setServiceIds((current) => current.includes(serviceId) ? current.filter((id) => id !== serviceId) : [...current, serviceId]);
  };

  const save = async () => {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const detail = await businessManagementService.saveStaff(business.id, {
        id: editingId ?? undefined,
        name,
        userId: userId.trim() || undefined,
        serviceIds,
        active,
      });
      onSaved(detail);
      setSaved(true);
      reset();
    } catch {
      setError(t("manage.panel.error"));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (staff: Staff) => {
    setError("");
    try {
      const detail = await businessManagementService.saveStaff(business.id, {
        id: staff.id,
        name: staff.name,
        userId: staff.userId,
        serviceIds: staff.serviceIds ?? business.services.map((service) => service.id),
        active: !staff.active,
      });
      onSaved(detail);
    } catch {
      setError(t("manage.panel.error"));
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3 p-4">
        <h2 className="text-section text-text">{t(editingId ? "manage.panel.editStaff" : "manage.panel.newStaff")}</h2>
        <Input label={t("manage.panel.staffName")} value={name} onChange={(event) => setName(event.target.value)} />
        <Input label={t("manage.panel.staffUserId")} value={userId} onChange={(event) => setUserId(event.target.value)} dir="ltr" helperText={t("manage.panel.staffUserHint")} />
        <fieldset className="flex flex-col gap-2 rounded-lg border border-border p-3">
          <legend className="px-1 text-small text-text-muted">{t("manage.panel.capabilities")}</legend>
          {business.services.filter((service) => service.active).map((service) => (
            <label key={service.id} className="flex min-h-11 items-center gap-2 text-small text-text">
              <input
                type="checkbox"
                checked={serviceIds.includes(service.id)}
                onChange={() => toggleService(service.id)}
              />
              {service.name}
            </label>
          ))}
        </fieldset>
        <p className="text-small text-text-muted">{t("manage.panel.ownBookingsOnly")}</p>
        <label className="flex items-center gap-2 text-small text-text">
          <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
          {t("manage.panel.active")}
        </label>
        {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
        {saved ? <p role="status" className="text-small text-success">{t("manage.panel.saved")}</p> : null}
        <div className="flex gap-2">
          <Button onClick={save} disabled={saving}>{saving ? t("common.loading") : t("common.save")}</Button>
          {editingId ? <Button variant="soft" onClick={reset}>{t("common.cancel")}</Button> : null}
        </div>
      </Card>
      {(business.staff ?? []).length === 0 ? <EmptyState message={t("frontend.business.emptyStaff")} /> : (
      <ul className="flex flex-col gap-2" aria-label={t("manage.panel.staffTitle")}>
        {(business.staff ?? []).map((staff) => (
          <li key={staff.id}>
            <ListRow
              title={staff.name}
              subtitle={`${t("manage.panel.ownBookingsOnly")} · ${(staff.serviceIds ?? business.services.map((service) => service.id)).length} ${t("manage.panel.servicesAssigned")}`}
              leading={<StatusBadge tone={staff.active ? "success" : "danger"}>{t(staff.active ? "manage.panel.active" : "manage.panel.inactive")}</StatusBadge>}
              trailing={<div className="flex gap-1"><Button variant="soft" size="sm" onClick={() => edit(staff)}>{t("manage.panel.edit")}</Button><Button variant="soft" size="sm" onClick={() => toggle(staff)}>{t(staff.active ? "manage.panel.deactivate" : "manage.panel.activate")}</Button></div>}
            />
          </li>
        ))}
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
      {(business, onSaved) => <StaffForm business={business} onSaved={onSaved} />}
    </ManagementPanel>
  );
}

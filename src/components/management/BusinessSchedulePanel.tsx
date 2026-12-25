import { useState } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Input } from "@/components/base/Input";
import { ListRow } from "@/components/base/ListRow";
import { Select } from "@/components/base/Select";
import { StatusBadge } from "@/components/base/StatusBadge";
import { ManagementPanel } from "@/components/management/ManagementPanel";
import { useSession } from "@/composables/session";
import { t, type MessageKey } from "@/i18n";
import { minutesToTime, timeToMinutes } from "@/lib/schedule";
import { canCreateSchedule, canEditScheduleRule } from "@/lib/businessAccess";
import { businessManagementService } from "@/services";
import type { BusinessDetail, ScheduleRule } from "@/types/models";

const weekdayKeys: MessageKey[] = [
  "ui.weekdays.saturday",
  "ui.weekdays.sunday",
  "ui.weekdays.monday",
  "ui.weekdays.tuesday",
  "ui.weekdays.wednesday",
  "ui.weekdays.thursday",
  "ui.weekdays.friday",
];

function ScheduleForm({ business, onSaved }: { business: BusinessDetail; onSaved: (detail: BusinessDetail) => void }) {
  const { session } = useSession();
  const staffOnly = session.role === "staff";
  const ownStaff = (business.staff ?? []).filter((staff) => staff.active);
  const initialStaffId = staffOnly ? ownStaff[0]?.id ?? "any" : "any";
  const [editingId, setEditingId] = useState<string | null>(null);
  const [weekday, setWeekday] = useState(0);
  const [start, setStart] = useState("10:00");
  const [end, setEnd] = useState("20:00");
  const [staffId, setStaffId] = useState(initialStaffId);
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const reset = () => {
    setEditingId(null);
    setWeekday(0);
    setStart("10:00");
    setEnd("20:00");
    setStaffId(initialStaffId);
    setActive(true);
    setError("");
  };

  const edit = (rule: ScheduleRule) => {
    setEditingId(rule.id);
    setWeekday(rule.weekday);
    setStart(minutesToTime(rule.startMinute));
    setEnd(minutesToTime(rule.endMinute));
    setStaffId(rule.staffId ?? initialStaffId);
    setActive(rule.active);
    setError("");
  };

  const save = async () => {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const detail = await businessManagementService.saveSchedule(business.id, {
        id: editingId ?? undefined,
        weekday,
        startMinute: timeToMinutes(start),
        endMinute: timeToMinutes(end),
        staffId: staffId === "any" ? undefined : staffId,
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

  const canSave = canCreateSchedule(business, session, staffId === "any" ? undefined : staffId);

  const toggle = async (rule: ScheduleRule) => {
    setError("");
    try {
      const detail = await businessManagementService.saveSchedule(business.id, {
        id: rule.id,
        weekday: rule.weekday,
        startMinute: rule.startMinute,
        endMinute: rule.endMinute,
        staffId: rule.staffId,
        active: !rule.active,
      });
      onSaved(detail);
    } catch {
      setError(t("manage.panel.error"));
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3 p-4">
        <h2 className="text-section text-text">{t(editingId ? "manage.panel.editSchedule" : "manage.panel.newSchedule")}</h2>
        <Select
          label={t("manage.panel.weekday")}
          value={String(weekday)}
          options={weekdayKeys.map((key, index) => ({ value: String(index), label: t(key) }))}
          onChange={(value) => setWeekday(Number(value))}
        />
        <div className="grid grid-cols-2 gap-3">
          <Input label={t("manage.panel.startTime")} type="time" value={start} onChange={(event) => setStart(event.target.value)} />
          <Input label={t("manage.panel.endTime")} type="time" value={end} onChange={(event) => setEnd(event.target.value)} />
        </div>
        <Select
          label={t("manage.panel.scheduleStaff")}
          value={staffId}
          options={[
            ...(!staffOnly ? [{ value: "any", label: t("manage.panel.businessWide") }] : []),
            ...ownStaff.map((staff) => ({ value: staff.id, label: staff.name })),
          ]}
          onChange={setStaffId}
        />
        <label className="flex items-center gap-2 text-small text-text">
          <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
          {t("manage.panel.active")}
        </label>
        {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
        {saved ? <p role="status" className="text-small text-success">{t("manage.panel.saved")}</p> : null}
        <div className="flex gap-2">
          <Button onClick={save} disabled={saving || !canSave}>{saving ? t("common.loading") : t("common.save")}</Button>
          {editingId ? <Button variant="soft" onClick={reset}>{t("common.cancel")}</Button> : null}
        </div>
      </Card>
      <ul className="flex flex-col gap-2" aria-label={t("manage.panel.scheduleTitle")}>
        {(business.scheduleRules ?? []).map((rule) => (
          <li key={rule.id}>
            <ListRow
              title={t(weekdayKeys[rule.weekday] ?? "ui.weekdays.saturday")}
              subtitle={`${minutesToTime(rule.startMinute)} – ${minutesToTime(rule.endMinute)}${rule.staffId ? ` · ${(business.staff ?? []).find((staff) => staff.id === rule.staffId)?.name ?? rule.staffId}` : ""}`}
              leading={<StatusBadge tone={rule.active ? "success" : "danger"}>{t(rule.active ? "manage.panel.active" : "manage.panel.inactive")}</StatusBadge>}
              trailing={canEditScheduleRule(business, session, rule) ? (
                <div className="flex gap-1"><Button variant="soft" size="sm" onClick={() => edit(rule)}>{t("manage.panel.edit")}</Button><Button variant="soft" size="sm" onClick={() => toggle(rule)}>{t(rule.active ? "manage.panel.deactivate" : "manage.panel.activate")}</Button></div>
              ) : <span className="text-small text-text-muted">{t("manage.panel.readOnly")}</span>}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BusinessSchedulePanel({ businessId, onBack }: { businessId: string; onBack: () => void }) {
  const { session } = useSession();
  if (session.role !== "business" && session.role !== "admin" && session.role !== "staff") {
    return <p role="alert" className="text-small text-danger">{t("manage.panel.forbidden")}</p>;
  }
  return (
    <ManagementPanel businessId={businessId} title={t("manage.panel.scheduleTitle")} description={t("manage.panel.scheduleDescription")} onBack={onBack}>
      {(business, onSaved) => (business.mode ?? "booking") === "showcase" ? (
        <p className="text-small text-text-muted">{t("manage.panel.showcaseHidden")}</p>
      ) : <ScheduleForm business={business} onSaved={onSaved} />}
    </ManagementPanel>
  );
}

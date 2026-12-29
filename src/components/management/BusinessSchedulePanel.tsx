import { IconPlus, IconTrash } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Select } from "@/components/base/Select";
import { Switch } from "@/components/base/Switch";
import { ManagementPanel } from "@/components/management/ManagementPanel";
import { BookingImpactNotice } from "@/components/management/BookingImpactNotice";
import { useSession } from "@/composables/session";
import { t, type MessageKey } from "@/i18n";
import { businessAccess } from "@/lib/businessAccess";
import { formatMinuteTime } from "@/lib/format";
import { scheduleBreaksAreValid } from "@/lib/booking";
import { businessManagementService } from "@/services";
import type { BusinessDetail, ScheduleBreak, ScheduleRule, Staff } from "@/types/models";
import type { ScheduleBreakInput, ScheduleRuleInput } from "@/services";

const weekdayKeys: MessageKey[] = [
  "manage.panel.weekdays.saturday",
  "manage.panel.weekdays.sunday",
  "manage.panel.weekdays.monday",
  "manage.panel.weekdays.tuesday",
  "manage.panel.weekdays.wednesday",
  "manage.panel.weekdays.thursday",
  "manage.panel.weekdays.friday",
];

const timeOptions = Array.from({ length: 49 }, (_, index) => ({
  value: String(index * 30),
  label: formatMinuteTime(index * 30),
}));
const fromOptions = timeOptions.slice(0, -1);
const toOptions = timeOptions.slice(1);

interface DayDraft {
  id?: string;
  weekday: number;
  startMinute: number;
  endMinute: number;
  active: boolean;
}

function staffForScope(business: BusinessDetail, scope: string): Staff | undefined {
  return scope === "business" ? undefined : business.staff?.find((member) => member.id === scope);
}

function rulesForScope(business: BusinessDetail, scope: string): ScheduleRuleInput[] {
  const staff = staffForScope(business, scope);
  if (!staff) return (business.scheduleRules ?? []).filter((rule) => !rule.staffId);
  const legacy = (business.scheduleRules ?? []).filter((rule) => rule.staffId === staff.id);
  if (staff.scheduleRules !== undefined || legacy.length > 0) return staff.scheduleRules ?? legacy;
  // Inherited values are copied without ids so saving creates a real staff schedule.
  return (business.scheduleRules ?? []).filter((rule) => !rule.staffId).map((rule) => ({
    weekday: rule.weekday,
    startMinute: rule.startMinute,
    endMinute: rule.endMinute,
    active: rule.active,
    staffId: staff.id,
  }));
}

function breaksForScope(business: BusinessDetail, scope: string): ScheduleBreakInput[] {
  const staff = staffForScope(business, scope);
  if (!staff) return [...(business.breaks ?? [])];
  if (staff.breaks !== undefined) return [...staff.breaks];
  const legacy = (business.scheduleRules ?? []).filter((rule) => rule.staffId === staff.id);
  if (staff.scheduleRules !== undefined || legacy.length > 0) return [];
  return (business.breaks ?? []).map((item) => ({
    weekday: item.weekday,
    startMinute: item.startMinute,
    endMinute: item.endMinute,
    active: item.active,
  }));
}

function daysForScope(business: BusinessDetail, scope: string): DayDraft[] {
  const rules = rulesForScope(business, scope);
  return weekdayKeys.map((_, weekday) => {
    const rule = rules.find((item) => item.weekday === weekday && item.active)
      ?? rules.find((item) => item.weekday === weekday);
    return {
      id: rule?.id,
      weekday,
      startMinute: rule?.startMinute ?? 540,
      endMinute: rule?.endMinute ?? 1020,
      active: rule?.active ?? false,
    };
  });
}

function firstFreeBreak(day: DayDraft, breaks: readonly ScheduleBreakInput[]): { startMinute: number; endMinute: number } | null {
  const occupied = breaks.filter((item) => item.active !== false && item.weekday === day.weekday);
  for (let start = day.startMinute; start + 30 <= day.endMinute; start += 30) {
    const end = start + 30;
    if (!occupied.some((item) => start < item.endMinute && item.startMinute < end)) {
      return { startMinute: start, endMinute: end };
    }
  }
  return null;
}

function ScheduleForm({ business, onSaved }: { business: BusinessDetail; onSaved: (detail: BusinessDetail) => void }) {
  const { session } = useSession();
  const staffOnly = session.role === "staff";
  const access = businessAccess(business, session);
  const ownStaff = (business.staff ?? []).filter((member) => member.active && (member.status == null || member.status === "active"));
  const [scope, setScope] = useState(staffOnly ? ownStaff[0]?.id ?? "business" : "business");
  const [days, setDays] = useState<DayDraft[]>(() => daysForScope(business, scope));
  const [breaks, setBreaks] = useState<ScheduleBreakInput[]>(() => breaksForScope(business, scope));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const selectedStaff = staffForScope(business, scope);
  const canSave = scope === "business"
    ? access.owner
    : access.owner || ownStaff.some((member) => member.id === scope);
  const staffOptions = [
    ...(!staffOnly ? [{ value: "business", label: t("manage.panel.businessWide") }] : []),
    ...ownStaff.map((staff) => ({ value: staff.id, label: staff.name })),
  ];

  const changeScope = (next: string) => {
    setScope(next);
    setDays(daysForScope(business, next));
    setBreaks(breaksForScope(business, next));
    setDirty(false);
    setSaved(false);
    setError("");
  };

  const patchDay = (weekday: number, patch: Partial<DayDraft>) => {
    setDays((current) => current.map((day) => day.weekday === weekday ? { ...day, ...patch } : day));
    setDirty(true);
    setSaved(false);
    setError("");
  };

  const addBreak = (day: DayDraft) => {
    const free = firstFreeBreak(day, breaks);
    if (!free) {
      setError(t("manage.panel.invalidBreak"));
      return;
    }
    setBreaks((current) => [...current, { weekday: day.weekday, ...free, active: true }]);
    setDirty(true);
    setSaved(false);
    setError("");
  };

  const patchBreak = (index: number, patch: Partial<ScheduleBreakInput>) => {
    setBreaks((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item));
    setDirty(true);
    setSaved(false);
    setError("");
  };

  const save = async () => {
    const rules = days.map((day) => ({
      id: day.id,
      weekday: day.weekday,
      startMinute: day.startMinute,
      endMinute: day.endMinute,
      active: day.active,
      staffId: scope === "business" ? undefined : scope,
    }));
    const validationRules: ScheduleRule[] = days.map((day) => ({
      id: day.id ?? `draft-day-${day.weekday}`,
      businessId: business.id,
      staffId: scope === "business" ? undefined : scope,
      weekday: day.weekday,
      startMinute: day.startMinute,
      endMinute: day.endMinute,
      active: day.active,
    }));
    const validationBreaks: ScheduleBreak[] = breaks.map((item, index) => ({
      id: item.id ?? `draft-break-${index}`,
      weekday: item.weekday,
      startMinute: item.startMinute,
      endMinute: item.endMinute,
      active: item.active ?? true,
    }));
    if (!scheduleBreaksAreValid(validationBreaks, validationRules)) {
      setError(t("manage.panel.invalidBreak"));
      return;
    }
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const detail = await businessManagementService.saveScheduleDraft(business.id, {
        staffId: scope === "business" ? undefined : scope,
        rules,
        breaks,
      });
      onSaved(detail);
      setDays(daysForScope(detail, scope));
      setBreaks(breaksForScope(detail, scope));
      setDirty(false);
      setSaved(true);
    } catch {
      setError(t("manage.panel.error"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 pb-24">
      <Card className="flex flex-col gap-3 p-4">
        <Select
          label={t("manage.panel.scheduleStaff")}
          value={scope}
          options={staffOptions}
          onChange={changeScope}
          disabled={saving}
        />
        <p className="text-small text-text-muted">{t(selectedStaff ? "manage.panel.staffScheduleHint" : "manage.panel.businessScheduleHint")}</p>
      </Card>

      <div className="flex flex-col gap-3" aria-label={t("manage.panel.scheduleTitle")}>
        {days.map((day) => {
          const dayBreaks = breaks
            .map((item, index) => ({ item, index }))
            .filter(({ item }) => item.weekday === day.weekday);
          return (
            <Card key={day.weekday} className="flex flex-col gap-3 p-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-section text-text">{t(weekdayKeys[day.weekday] ?? "ui.weekdays.saturday")}</h2>
                <div className="flex items-center gap-2">
                  <span className="text-small text-text-muted">{t(day.active ? "manage.panel.working" : "manage.panel.closed")}</span>
                  <Switch
                    label={t(day.active ? "manage.panel.markClosed" : "manage.panel.markWorking", { day: t(weekdayKeys[day.weekday] ?? "ui.weekdays.saturday") })}
                    checked={day.active}
                    disabled={!canSave || saving}
                    onChange={(active) => patchDay(day.weekday, { active })}
                  />
                </div>
              </div>
              {day.active ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <Select
                      label={t("manage.panel.startTime")}
                      value={String(day.startMinute)}
                      options={fromOptions}
                      onChange={(value) => patchDay(day.weekday, { startMinute: Number(value) })}
                      disabled={!canSave || saving}
                    />
                    <Select
                      label={t("manage.panel.endTime")}
                      value={String(day.endMinute)}
                      options={toOptions}
                      onChange={(value) => patchDay(day.weekday, { endMinute: Number(value) })}
                      disabled={!canSave || saving}
                    />
                  </div>
                  {canSave ? (
                    <div className="flex flex-col gap-2 border-t border-border pt-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-small font-bold text-text">{t("manage.panel.breaksTitle")}</h3>
                        <Button variant="soft" size="sm" disabled={saving} onClick={() => addBreak(day)} iconStart={<IconPlus className="icon-sm" aria-hidden="true" />}>
                          {t("manage.panel.addBreak")}
                        </Button>
                      </div>
                      {dayBreaks.map(({ item, index }) => (
                        <div key={item.id ?? `new-${index}`} className="grid grid-cols-2 items-end gap-2">
                          <Select
                            label={t("manage.panel.breakFrom")}
                            value={String(item.startMinute)}
                            options={fromOptions}
                            onChange={(value) => patchBreak(index, { startMinute: Number(value) })}
                            disabled={saving}
                          />
                          <Select
                            label={t("manage.panel.breakTo")}
                            value={String(item.endMinute)}
                            options={toOptions}
                            onChange={(value) => patchBreak(index, { endMinute: Number(value) })}
                            disabled={saving}
                          />
                          <Button
                            variant="soft"
                            size="sm"
                            className="col-span-2"
                            aria-label={t("manage.panel.removeBreak")}
                            disabled={saving}
                            onClick={() => {
                              setBreaks((current) => current.filter((_, itemIndex) => itemIndex !== index));
                              setDirty(true);
                            }}
                            iconStart={<IconTrash className="icon-sm" aria-hidden="true" />}
                          >
                            {t("manage.panel.remove")}
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </>
              ) : <p className="text-small text-text-muted">{t("manage.panel.closedHint")}</p>}
            </Card>
          );
        })}
      </div>

      <BookingImpactNotice business={business} enabled={!staffOnly && scope === "business"} />
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
      {saved ? <p role="status" className="text-small text-success">{t("manage.panel.saved")}</p> : null}
      <div data-save-bar className="sticky bottom-nav-offset z-20 -mx-4 mt-auto border-t border-border bg-glass p-4 pb-safe shadow-float backdrop-blur-glass">
        <div className="flex items-center gap-3">
          <p className="min-w-0 flex-1 text-small text-text-muted">{t(dirty ? "manage.panel.unsaved" : "manage.panel.scheduleSaved")}</p>
          <Button onClick={() => void save()} disabled={!dirty || saving || !canSave}>
            {saving ? t("common.loading") : t("manage.panel.saveChanges")}
          </Button>
        </div>
      </div>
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
      ) : <ScheduleForm key={business.id} business={business} onSaved={onSaved} />}
    </ManagementPanel>
  );
}

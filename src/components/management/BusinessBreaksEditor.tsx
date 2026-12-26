import { useState } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { ListRow } from "@/components/base/ListRow";
import { Select } from "@/components/base/Select";
import { t, type MessageKey } from "@/i18n";
import { formatMinuteTime } from "@/lib/format";
import { businessManagementService } from "@/services";
import type { BusinessDetail, ScheduleBreak } from "@/types/models";

const weekdays: MessageKey[] = [
  "ui.weekdays.saturday",
  "ui.weekdays.sunday",
  "ui.weekdays.monday",
  "ui.weekdays.tuesday",
  "ui.weekdays.wednesday",
  "ui.weekdays.thursday",
  "ui.weekdays.friday",
];
const timeOptions = Array.from({ length: 49 }, (_, index) => {
  const minute = index * 30;
  return { value: String(minute), label: formatMinuteTime(minute) };
});

/** Owner-only break collection editor; the later B schedule redesign can replace this presentation. */
export function BusinessBreaksEditor({
  business,
  onSaved,
  enabled,
}: {
  business: BusinessDetail;
  onSaved: (detail: BusinessDetail) => void;
  enabled: boolean;
}) {
  const [weekday, setWeekday] = useState("0");
  const [start, setStart] = useState("720");
  const [end, setEnd] = useState("840");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  if (!enabled || (business.mode ?? "booking") === "showcase") return null;

  const save = async () => {
    setSaving(true);
    setError(false);
    try {
      const detail = await businessManagementService.updateBusiness(business.id, {
        breaks: [
          ...(business.breaks ?? []),
          { weekday: Number(weekday), startMinute: Number(start), endMinute: Number(end), active: true },
        ],
      });
      onSaved(detail);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: ScheduleBreak) => {
    setSaving(true);
    setError(false);
    try {
      const detail = await businessManagementService.updateBusiness(business.id, {
        breaks: (business.breaks ?? []).filter((breakItem) => breakItem.id !== item.id),
      });
      onSaved(detail);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  const breaks = [...(business.breaks ?? [])].sort((a, b) => a.weekday - b.weekday || a.startMinute - b.startMinute);
  return (
    <Card className="flex flex-col gap-3 p-4">
      <div>
        <h2 className="text-section text-text">{t("manage.panel.breaksTitle")}</h2>
        <p className="text-small text-text-muted">{t("manage.panel.breaksHint")}</p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Select
          label={t("manage.panel.weekday")}
          value={weekday}
          options={weekdays.map((key, index) => ({ value: String(index), label: t(key) }))}
          onChange={setWeekday}
        />
        <Select
          label={t("manage.panel.breakFrom")}
          value={start}
          options={timeOptions.slice(0, -1)}
          onChange={setStart}
        />
        <Select
          label={t("manage.panel.breakTo")}
          value={end}
          options={timeOptions.slice(1)}
          onChange={setEnd}
        />
      </div>
      <Button onClick={() => void save()} disabled={saving}>{saving ? t("common.loading") : t("manage.panel.addBreak")}</Button>
      {error ? <p role="alert" className="text-small text-danger">{t("manage.panel.invalidBreak")}</p> : null}
      {breaks.length > 0 ? (
        <ul className="flex flex-col gap-2" aria-label={t("manage.panel.breaksTitle")}>
          {breaks.map((item) => (
            <li key={item.id}>
              <ListRow
                title={t(weekdays[item.weekday] ?? "ui.weekdays.saturday")}
                subtitle={`${formatMinuteTime(item.startMinute)} – ${formatMinuteTime(item.endMinute)}`}
                leading={<span className="size-2 rounded-full bg-primary" aria-hidden="true" />}
                trailing={<Button variant="soft" size="sm" disabled={saving} onClick={() => void remove(item)}>{t("manage.panel.removeBreak")}</Button>}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}

import * as Popover from "@radix-ui/react-popover";
import { IconCalendar, IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { useId, useState, type ReactNode } from "react";
import { Dialog } from "@/components/base/Dialog";
import { IconButton } from "@/components/base/IconButton";
import { t, type MessageKey } from "@/i18n";
import { formatNumber } from "@/lib/format";
import {
  dateInJalaliMonth,
  formatJalaliFullDate,
  getJalaliMonthGrid,
  isSameDay,
  shiftJalaliMonth,
  tehranDay,
  toJalali,
  toTehranNoon,
} from "@/lib/jalali";
import { cn } from "@/utils/cn";

const weekdayKeys: MessageKey[] = [
  "ui.weekdays.saturday",
  "ui.weekdays.sunday",
  "ui.weekdays.monday",
  "ui.weekdays.tuesday",
  "ui.weekdays.wednesday",
  "ui.weekdays.thursday",
  "ui.weekdays.friday",
];

const monthKeys: MessageKey[] = [
  "ui.datePicker.months.farvardin",
  "ui.datePicker.months.ordibehesht",
  "ui.datePicker.months.khordad",
  "ui.datePicker.months.tir",
  "ui.datePicker.months.mordad",
  "ui.datePicker.months.shahrivar",
  "ui.datePicker.months.mehr",
  "ui.datePicker.months.aban",
  "ui.datePicker.months.azar",
  "ui.datePicker.months.dey",
  "ui.datePicker.months.bahman",
  "ui.datePicker.months.esfand",
];

const yearFormat = new Intl.NumberFormat("fa-IR", { useGrouping: false });

interface DatePickerProps {
  id?: string;
  label: string;
  value: Date | null;
  onChange: (date: Date | null) => void;
  placeholder?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  clearable?: boolean;
  minDate?: Date;
  maxDate?: Date;
  /** Optional layer/theme class for portaled content inside a modal shell. */
  contentClassName?: string;
  /** `modal` opens a centred dialog so the calendar stays usable on narrow screens. */
  presentation?: "popover" | "modal";
  className?: string;
}

interface CalendarPanelProps {
  visibleMonth: Date;
  value: Date | null;
  minTime: number | null;
  maxTime: number | null;
  currentYear: number;
  yearOptions: number[];
  gridDays: (Date | null)[];
  clearable: boolean;
  onShowMonth: (year: number, month: number) => void;
  onShiftMonth: (delta: number) => void;
  onSelectDay: (day: Date) => void;
  onClear: () => void;
}

function CalendarPanel({
  visibleMonth,
  value,
  minTime,
  maxTime,
  currentYear,
  yearOptions,
  gridDays,
  clearable,
  onShowMonth,
  onShiftMonth,
  onSelectDay,
  onClear,
}: CalendarPanelProps) {
  return (
    <>
      <div className="mb-2 flex items-center gap-2">
        <IconButton
          label={t("ui.datePicker.previousMonth")}
          size="sm"
          onClick={() => onShiftMonth(-1)}
        >
          <IconChevronRight className="icon-md" aria-hidden="true" />
        </IconButton>
        <div className="grid min-w-0 flex-1 grid-cols-2 gap-2">
          <select
            aria-label={t("ui.datePicker.year")}
            value={currentYear}
            className="ui-field min-w-0 px-2 text-small"
            onChange={(event) => onShowMonth(Number(event.target.value), toJalali(visibleMonth).month)}
          >
            {yearOptions.map((year) => <option key={year} value={year}>{yearFormat.format(year)}</option>)}
          </select>
          <select
            aria-label={t("ui.datePicker.month")}
            value={toJalali(visibleMonth).month}
            className="ui-field min-w-0 px-2 text-small"
            onChange={(event) => onShowMonth(currentYear, Number(event.target.value))}
          >
            {monthKeys.map((key, index) => <option key={key} value={index + 1}>{t(key)}</option>)}
          </select>
        </div>
        <IconButton
          label={t("ui.datePicker.nextMonth")}
          size="sm"
          onClick={() => onShiftMonth(1)}
        >
          <IconChevronLeft className="icon-md" aria-hidden="true" />
        </IconButton>
      </div>
      <div role="group" aria-label={t("ui.datePicker.calendar")} className="grid grid-cols-7 gap-1">
        {weekdayKeys.map((key) => (
          <span key={key} className="flex min-h-8 items-center justify-center text-small text-text-muted">
            {t(key)}
          </span>
        ))}
        {gridDays.map((day, index) => {
          if (!day) return <span key={`empty-${index}`} aria-hidden="true" className="min-h-11" />;
          const selected = value ? isSameDay(day, value) : false;
          const today = isSameDay(day, new Date());
          const time = day.getTime();
          const dayDisabled =
            (minTime !== null && time < minTime) || (maxTime !== null && time > maxTime);
          return (
            <button
              key={day.toISOString()}
              type="button"
              aria-pressed={selected}
              aria-current={today ? "date" : undefined}
              disabled={dayDisabled}
              onClick={() => onSelectDay(day)}
              className={cn(
                "pressable flex min-h-11 min-w-0 items-center justify-center rounded-md text-small transition-motion",
                dayDisabled
                  ? "bg-surface-2 text-text-muted opacity-60"
                  : selected
                    ? "bg-primary font-bold text-on-primary"
                    : "text-text",
                !dayDisabled && !selected && today && "border border-primary",
              )}
            >
              {formatNumber(toJalali(day).day)}
            </button>
          );
        })}
      </div>
      {clearable && value ? (
        <button
          type="button"
          onClick={onClear}
          className="pressable mt-2 min-h-11 w-full rounded-md text-small text-primary"
        >
          {t("ui.datePicker.clear")}
        </button>
      ) : null}
    </>
  );
}

/** Jalali date picker with direct year/month selection and a Saturday-first day grid. */
export function DatePicker({
  id,
  label,
  value,
  onChange,
  placeholder = t("ui.datePicker.placeholder"),
  helperText,
  error,
  disabled = false,
  clearable = false,
  minDate,
  maxDate,
  contentClassName,
  presentation = "popover",
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState<Date>(() => value ?? minDate ?? new Date());
  const generatedId = useId();
  const triggerId = id ?? `${generatedId}-trigger`;
  const descriptionId = `${generatedId}-description`;
  const grid = getJalaliMonthGrid(visibleMonth);
  const minTime = minDate ? tehranDay(minDate).getTime() : null;
  const maxTime = maxDate ? tehranDay(maxDate).getTime() : null;
  const currentYear = toJalali(visibleMonth).year;
  const valueYear = value ? toJalali(value).year : currentYear;
  const minYear = minDate ? toJalali(minDate).year : null;
  const maxYear = maxDate ? toJalali(maxDate).year : null;
  const years = [currentYear, valueYear, minYear, maxYear].filter((year): year is number => year !== null);
  const firstYear = Math.min(...years) - 50;
  const lastYear = Math.max(...years) + 50;
  const yearOptions = Array.from({ length: lastYear - firstYear + 1 }, (_, index) => firstYear + index);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen && value) setVisibleMonth(value);
  };

  const showMonth = (year: number, month: number) => {
    setVisibleMonth(dateInJalaliMonth(visibleMonth, year, month, value ? toJalali(value).day : 1));
  };

  const selectDay = (day: Date) => {
    const time = day.getTime();
    if ((minTime !== null && time < minTime) || (maxTime !== null && time > maxTime)) return;
    const selected = toTehranNoon(day);
    onChange(selected);
    setVisibleMonth(selected);
    setOpen(false);
  };

  const calendar: ReactNode = (
    <CalendarPanel
      visibleMonth={visibleMonth}
      value={value}
      minTime={minTime}
      maxTime={maxTime}
      currentYear={currentYear}
      yearOptions={yearOptions}
      gridDays={grid.days}
      clearable={clearable}
      onShowMonth={showMonth}
      onShiftMonth={(delta) => setVisibleMonth(shiftJalaliMonth(visibleMonth, delta))}
      onSelectDay={selectDay}
      onClear={() => {
        onChange(null);
        setOpen(false);
      }}
    />
  );

  const trigger = (
    <button
      id={triggerId}
      type="button"
      disabled={disabled}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-invalid={error ? true : undefined}
      aria-describedby={error || helperText ? descriptionId : undefined}
      className="ui-field flex w-full items-center gap-2 text-start"
      onClick={presentation === "modal" ? () => handleOpenChange(true) : undefined}
    >
      <IconCalendar className="icon-md shrink-0 text-primary" aria-hidden="true" />
      <span className={cn("min-w-0 flex-1 truncate", !value && "text-text-muted")}>
        {value ? formatJalaliFullDate(value) : placeholder}
      </span>
    </button>
  );

  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <label htmlFor={triggerId} className="text-small text-text-muted">
        {label}
      </label>
      {presentation === "modal" ? (
        <>
          {trigger}
          <Dialog open={open} onOpenChange={handleOpenChange} title={label}>
            {calendar}
          </Dialog>
        </>
      ) : (
        <Popover.Root open={open} onOpenChange={handleOpenChange}>
          <Popover.Trigger asChild>
            {trigger}
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content className={cn("ui-popover-content w-80 p-3", contentClassName)} align="start" sideOffset={4}>
              {calendar}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      )}
      {error || helperText ? (
        <p
          id={descriptionId}
          className={cn("text-small", error ? "text-danger" : "text-text-muted")}
        >
          {error ?? helperText}
        </p>
      ) : null}
    </div>
  );
}

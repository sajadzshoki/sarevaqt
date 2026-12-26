import { t } from "@/i18n";
import { formatJalaliDayMonth, formatJalaliWeekday } from "@/lib/format";
import { dateFromTehranDayKey } from "@/lib/booking";
import { formatJalaliFullDate } from "@/lib/jalali";
import type { BookingDay } from "@/types/models";
import { cn } from "@/utils/cn";

interface JalaliDayStripProps {
  days: readonly BookingDay[];
  value: string | null;
  today: string;
  onChange: (date: string) => void;
}

/** Horizontal Jalali calendar days; availability comes from the booking service. */
export function JalaliDayStrip({ days, value, today, onChange }: JalaliDayStripProps) {
  return (
    <div
      role="group"
      aria-label={t("booking.dateLabel")}
      className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1"
    >
      {days.map((day) => {
        const date = dateFromTehranDayKey(day.date);
        const iso = date.toISOString();
        const selected = value === day.date;
        const status = day.reason === "closed"
          ? t("booking.dayClosed")
          : day.reason === "full"
            ? t("booking.dayFull")
            : "";
        return (
          <button
            key={day.date}
            type="button"
            data-date={day.date}
            disabled={!day.available}
            aria-pressed={selected}
            aria-label={`${formatJalaliFullDate(date)}${status ? ` ${status}` : ""}`}
            onClick={() => onChange(day.date)}
            className={cn(
              "pressable flex min-w-20 shrink-0 flex-col items-center gap-0.5 rounded-md border px-2 py-2 text-small transition-motion",
              !day.available
                ? "border-border bg-surface-2 text-text-muted opacity-60 shadow-none"
                : selected
                  ? "border-primary bg-primary font-bold text-on-primary"
                  : "border-border bg-gradient-card text-text shadow-card",
            )}
          >
            <span className="flex items-center gap-1">
              {formatJalaliWeekday(iso)}
              {day.date === today ? <span className="text-primary">•</span> : null}
            </span>
            <span className="whitespace-nowrap">{formatJalaliDayMonth(iso)}</span>
          </button>
        );
      })}
    </div>
  );
}

import { useEffect, useRef } from "react";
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

const legend = [
  { key: "available", labelKey: "booking.legendAvailable", className: "border-border bg-surface-top" },
  { key: "full", labelKey: "booking.legendFull", className: "border-warning bg-warning-bg" },
  { key: "closed", labelKey: "booking.legendClosed", className: "border-danger bg-danger-bg" },
] as const;

/** Horizontal Jalali calendar days; availability comes from the booking service. */
export function JalaliDayStrip({ days, value, today, onChange }: JalaliDayStripProps) {
  const buttonRefs = useRef(new Map<string, HTMLButtonElement>());
  const daysKey = days.map((day) => day.date).join(",");

  // Keep the (first) selected day in view inside the horizontal strip.
  useEffect(() => {
    if (!value) return;
    const selected = buttonRefs.current.get(value);
    if (!selected) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    selected.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [value, daysKey]);

  return (
    <div className="flex flex-col gap-2">
      <ul aria-label={t("booking.dateLabel")} className="flex flex-wrap items-center gap-3 text-small text-text-muted">
        {legend.map((item) => (
          <li key={item.key} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={cn("size-3.5 rounded-sm border", item.className)} />
            {t(item.labelKey)}
          </li>
        ))}
      </ul>
      <div
        role="group"
        aria-label={t("booking.dateLabel")}
        className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1"
      >
        {days.map((day) => {
          const date = dateFromTehranDayKey(day.date);
          const iso = date.toISOString();
          const selected = value === day.date;
          const isFull = day.reason === "full";
          const isClosed = day.reason === "closed";
          const status = isClosed
            ? t("booking.dayClosed")
            : isFull
              ? t("booking.dayFull")
              : "";
          return (
            <button
              key={day.date}
              ref={(element) => {
                if (element) buttonRefs.current.set(day.date, element);
                else buttonRefs.current.delete(day.date);
              }}
              type="button"
              data-date={day.date}
              disabled={!day.available}
              aria-pressed={selected}
              aria-label={`${formatJalaliFullDate(date)}${status ? ` ${status}` : ""}`}
              onClick={() => onChange(day.date)}
              className={cn(
                "pressable flex min-w-20 shrink-0 flex-col items-center gap-0.5 rounded-md border px-2 py-2 text-small transition-motion disabled:cursor-not-allowed",
                selected
                  ? "border-primary bg-primary font-bold text-on-primary"
                  : isClosed
                    ? "border-danger bg-danger-bg font-bold text-danger"
                    : isFull
                      ? "border-warning bg-warning-bg font-bold text-warning"
                      : "border-border bg-gradient-card text-text shadow-card",
              )}
            >
              <span className="flex items-center gap-1">
                {formatJalaliWeekday(iso)}
                {day.date === today ? <span className={selected ? "text-on-primary" : "text-primary"}>•</span> : null}
              </span>
              <span className="whitespace-nowrap">{formatJalaliDayMonth(iso)}</span>
              {status ? <span className="text-small font-bold">{status}</span> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

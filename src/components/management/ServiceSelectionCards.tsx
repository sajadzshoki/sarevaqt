import { IconCheck } from "@tabler/icons-react";
import { t } from "@/i18n";
import { formatNumber } from "@/lib/format";
import type { Service } from "@/types/models";
import { cn } from "@/utils/cn";

interface ServiceSelectionCardsProps {
  services: readonly Service[];
  selected: readonly string[];
  onToggle: (serviceId: string) => void;
  disabled?: boolean;
}

/** Selectable multi-service cards used for staff capabilities. */
export function ServiceSelectionCards({ services, selected, onToggle, disabled = false }: ServiceSelectionCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-2" role="group" aria-label={t("manage.panel.capabilities")}>
      {services.map((service) => {
        const checked = selected.includes(service.id);
        return (
          <button
            key={service.id}
            type="button"
            aria-pressed={checked}
            disabled={disabled}
            onClick={() => onToggle(service.id)}
            className={cn(
              "pressable flex min-h-20 flex-col items-start gap-1 rounded-md border p-3 text-start disabled:opacity-60",
              checked ? "border-primary bg-primary/10 text-text" : "border-border bg-surface-2 text-text",
            )}
          >
            <span className="flex w-full items-start justify-between gap-2">
              <span className="text-small font-bold">{service.name}</span>
              {checked ? <IconCheck className="icon-sm shrink-0 text-primary" aria-hidden="true" /> : null}
            </span>
            <span className="text-small text-text-muted">
              {t("common.minutes", { count: formatNumber(service.durationMinutes ?? 0) })}
              {service.price != null ? ` · ${formatNumber(service.price)} ${t("common.currency")}` : ""}
            </span>
          </button>
        );
      })}
    </div>
  );
}

import { IconChevronDown, IconChevronRight, IconClock, IconPhoto } from "@tabler/icons-react";
import { Button } from "@/components/base/Button";
import { EmptyState } from "@/components/base/EmptyState";
import { ListRow } from "@/components/base/ListRow";
import { PricePill } from "@/components/base/PricePill";
import { Thumb } from "@/components/base/Thumb";
import { t } from "@/i18n";
import { formatNumber } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import type { Service } from "@/types/models";

interface BusinessServiceListProps {
  services: Service[];
  serviceCount: number;
  showcase?: boolean;
  onSelectService?: (service: Service) => void;
  onOpenBooking?: () => void;
}

/** Services for booking, or the optional price/duration catalog for showcase. */
export function BusinessServiceList({
  services,
  serviceCount,
  showcase = false,
  onSelectService,
  onOpenBooking,
}: BusinessServiceListProps) {
  if (services.length === 0) return <EmptyState message={t("business.emptyServices")} />;
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-2">
        {services.map((service) => {
          const row = (
            <ListRow
              leading={service.imageUrl ? (
                <Thumb src={mediaUrl(service.imageUrl)} />
              ) : (
                <span className="grid size-14 shrink-0 place-items-center rounded-sm bg-surface-2">
                  <IconPhoto className="icon-md text-text-muted" aria-hidden="true" />
                </span>
              )}
              title={service.name}
              subtitle={service.durationMinutes != null ? (
                <>
                  <IconClock className="icon-sm" aria-hidden="true" />
                  {t("common.minutes", { count: formatNumber(service.durationMinutes) })}
                </>
              ) : (
                t("business.catalogNoDuration")
              )}
              trailing={showcase ? (
                service.price != null ? <PricePill amount={service.price} /> : null
              ) : (
                <span className="flex shrink-0 items-center gap-2">
                  <IconChevronRight className="icon-md text-text-muted" aria-hidden="true" />
                  {service.price != null && <PricePill amount={service.price} />}
                </span>
              )}
            />
          );
          return (
            <li key={service.id}>
              {!showcase && onSelectService ? (
                <button
                  type="button"
                  className="block w-full rounded-lg text-start focus-ring"
                  onClick={() => onSelectService(service)}
                >
                  {row}
                </button>
              ) : row}
            </li>
          );
        })}
      </ul>
      {!showcase ? (
        <Button variant="soft" block iconEnd={<IconChevronDown className="icon-md" aria-hidden="true" />} onClick={onOpenBooking}>
          {t("business.allServices", { count: formatNumber(serviceCount) })}
        </Button>
      ) : null}
    </div>
  );
}

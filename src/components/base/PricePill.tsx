import { t } from "@/i18n";
import { formatNumber } from "@/lib/format";
import { cn } from "@/utils/cn";

interface PricePillProps {
  /** Toman, integer. */
  amount: number;
  className?: string;
}

/** The `surface-2` pill with the formatted Toman price, e.g. at the end of a ListRow. */
export function PricePill({ amount, className }: PricePillProps) {
  return (
    <span
      className={cn(
        "shrink-0 whitespace-nowrap rounded-full bg-surface-2 px-3 py-1.5 text-small font-bold text-on-soft",
        className,
      )}
    >
      {t("common.price", { amount: formatNumber(amount) })}
    </span>
  );
}
